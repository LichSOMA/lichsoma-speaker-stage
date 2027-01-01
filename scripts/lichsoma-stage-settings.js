import { registerStageFonts } from './lichsoma-stage-webfont-editor.js';
/** settings: methods are attached to SpeakerStage; this is the shared stage controller. */

export const stageSettingsMethods = {
    _isOwnSettingDocument(setting) {
        if (!setting) return false;
        const namespace = setting.namespace ?? setting.parent?.namespace ?? '';
        const rawKey = String(setting.key ?? setting._id ?? setting.id ?? setting.name ?? '');
        return namespace === this.MODULE_ID || rawKey.startsWith(`${this.MODULE_ID}.`);
    },

    _getSettingDocumentKey(setting) {
        const rawKey = String(setting?.key ?? setting?._id ?? setting?.id ?? setting?.name ?? '');
        if (rawKey.startsWith(`${this.MODULE_ID}.`)) return rawKey.slice(this.MODULE_ID.length + 1);
        return rawKey;
    },

    /** 월드 설정 변경 (스테이지 중앙 제어) */
    _onWorldSettingChanged(setting) {
        if (!setting) return;
        const ns = setting.namespace ?? setting.parent?.namespace;
        const k = setting.key;
        if (ns !== this.MODULE_ID || k !== 'stageCentralControl') return;
        if (game.user?.isGM) return;
        if (game.settings.get(this.MODULE_ID, 'stageCentralControl')) {
            this._requestStageSync();
        }
        this._renderPlayerStageToggle($(document));
    },

    // 설정 등록
    registerSettings() {
        registerStageFonts();

        // 5. 대화창 타이핑 속도
        game.settings.register(this.MODULE_ID, 'typingSpeed', {
            name: game.i18n.localize('SPEAKERSTAGE.Settings.TypingSpeed.Name'),
            hint: game.i18n.localize('SPEAKERSTAGE.Settings.TypingSpeed.Hint'),
            scope: 'world',
            config: true,
            restricted: true,
            type: Number,
            default: 100,
            range: {
                min: 50,
                max: 150,
                step: 10
            }
        });

        // 6. 대화창 텍스트 제거 딜레이
        game.settings.register(this.MODULE_ID, 'textClearDelay', {
            name: game.i18n.localize('SPEAKERSTAGE.Settings.TextClearDelay.Name'),
            hint: game.i18n.localize('SPEAKERSTAGE.Settings.TextClearDelay.Hint'),
            scope: 'world',
            config: true,
            restricted: true,
            type: Number,
            default: 0,
            range: {
                min: 0,
                max: 30,
                step: 1
            }
        });

        // 7. 타이핑 사운드
        game.settings.register(this.MODULE_ID, 'typingSoundPath', {
            name: game.i18n.localize('SPEAKERSTAGE.Settings.TypingSound.Name'),
            hint: game.i18n.localize('SPEAKERSTAGE.Settings.TypingSound.Hint'),
            scope: 'world',
            config: true,
            restricted: true,
            type: String,
            filePicker: 'audio',
            default: ''
        });

        // 8. 타이핑 사운드 볼륨
        game.settings.register(this.MODULE_ID, 'typingSoundVolume', {
            name: game.i18n.localize('SPEAKERSTAGE.Settings.TypingVolume.Name'),
            hint: game.i18n.localize('SPEAKERSTAGE.Settings.TypingVolume.Hint'),
            scope: 'world',
            config: true,
            restricted: true,
            type: Number,
            default: 0.5,
            range: {
                min: 0,
                max: 1,
                step: 0.1
            }
        });

        // 9. 스테이지 중앙 제어 (GM이 스테이지 표시를 켜면 모든 클라이언트에 표시)
        game.settings.register(this.MODULE_ID, 'stageCentralControl', {
            name: game.i18n.localize('SPEAKERSTAGE.Settings.StageCentralControl.Name'),
            hint: game.i18n.localize('SPEAKERSTAGE.Settings.StageCentralControl.Hint'),
            scope: 'world',
            config: true,
            restricted: true,
            type: Boolean,
            default: false,
            onChange: () => {
                if (game.user?.isGM) {
                    this._broadcastGMStageState();
                }
            }
        });

        game.settings.register(this.MODULE_ID, 'disablePlayerStage', {
            name: game.i18n.localize('SPEAKERSTAGE.Settings.DisablePlayerStage.Name'),
            hint: game.i18n.localize('SPEAKERSTAGE.Settings.DisablePlayerStage.Hint'),
            scope: 'world',
            config: true,
            restricted: true,
            type: Boolean,
            default: false,
            onChange: () => this._refreshPlayerStagePolicy()
        });

        // 10. 스탠딩 모드
        game.settings.register(this.MODULE_ID, 'useStanding', {
            name: game.i18n.localize('SPEAKERSTAGE.Settings.UseStanding.Name') || '스탠딩 사용',
            hint: game.i18n.localize('SPEAKERSTAGE.Settings.UseStanding.Hint') || '켜면 액터별 스탠딩 이미지를 사용합니다. 끄거나 이미지가 없으면 포트레잇을 사용하며, GM/PL 배치와 진영별 공유 대화창은 동일하게 유지됩니다.',
            scope: 'world',
            config: true,
            restricted: true,
            type: Boolean,
            default: false,
            onChange: () => {
                this._refreshStandingMode();
            }
        });
    },

    /** 월드 설정 — GM 스테이지 표시가 모든 클라이언트에 강제 동기화 */
    isStageCentralControlEnabled() {
        try {
            return !!game.settings.get(this.MODULE_ID, 'stageCentralControl');
        } catch {
            return false;
        }
    },

    isPlayerStageDisabled() {
        try {
            return !!game.settings.get(this.MODULE_ID, 'disablePlayerStage');
        } catch {
            return false;
        }
    },

    _refreshPlayerStagePolicy() {
        if (this.isPlayerStageDisabled()) {
            for (const [actorId, data] of this._activeActors) {
                if (!this._isPlayerStandingActorData(data)) continue;
                const placementId = this._getStagePlacementId(actorId, data);
                this._rememberStageRetirement(actorId, placementId, data.userId);
                this._clearTypingEffectsForActor(actorId);
                this._clearStandingFocusForActor(actorId);
                this._activeActors.delete(actorId);
                this._pendingStageChat.delete(actorId);
                // Every client applies the world policy; only the primary GM
                // publishes retirements for clients still processing the setting.
                if (this._isPrimaryGM()) this._emitStagePacket({
                    action: 'removeStageActor', actorId, placementId, ownerUserId: data.userId
                });
            }
            this._pendingStageFocus.delete('player');
            $(document).find('.player-actor-toggle-btn').remove();
        }
        this._updateStageOverlay();
        this._syncStageRemovalControls();
        if (game.user?.isGM) this._renderBackstage($(document));
        else this._renderPlayerStageToggle($(document));
    },

    isStandingEnabled() {
        try {
            return !!game.settings.get(this.MODULE_ID, 'useStanding');
        } catch {
            return false;
        }
    },
};
