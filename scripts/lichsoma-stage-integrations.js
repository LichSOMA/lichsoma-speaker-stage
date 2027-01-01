/** integrations: methods are attached to SpeakerStage; this is the shared stage controller. */

export const stageIntegrationsMethods = {
    /**
     * 외부 HUD(CAIN Alter 등)가 스피커 스테이지와 겹칠 때 필요한 상태 클래스를 body에 동기화한다.
     * 실제 스타일 적용은 lichsoma-stage-integrations.css에서 수행한다.
     */
    setupExternalHudIntegration() {
        if (this._externalHudIntegrationStarted) return;
        this._externalHudIntegrationStarted = true;

        const schedule = () => this._scheduleExternalHudIntegrationSync();

        Hooks.once('ready', schedule);
        Hooks.on('lichsomaSpeakerStageVisibility', schedule);
    },

    _scheduleExternalHudIntegrationSync() {
        if (this._externalHudIntegrationTimer) window.clearTimeout(this._externalHudIntegrationTimer);
        this._externalHudIntegrationTimer = window.setTimeout(() => {
            this._externalHudIntegrationTimer = null;
            this._syncExternalHudIntegrationClasses();
        }, 0);
    },

    _syncExternalHudIntegrationClasses() {
        const body = document.body;
        if (!body) return;

        const overlay = document.getElementById('lichsoma-stage-overlay');
        // Retain the overlay's HUD state until the last exit animation completes.
        const visible = overlay && !overlay.classList.contains('hidden');
        const stageActive = !!visible && (this._stageActive || overlay.classList.contains('lichsoma-stage-overlay--leaving'));
        const hasStageSpeakers = stageActive && (this._activeActors.size > 0 ||
            !!overlay.querySelector('.stage-character-wrapper'));

        body.classList.toggle('lichsoma-speaker-stage-active', stageActive);
        body.classList.toggle('lichsoma-speaker-stage-has-speakers', hasStageSpeakers);
        body.classList.toggle('lichsoma-speaker-stage-gm', !!game.user?.isGM);
    },

    // 리사이즈 옵저버 설정 (사이드바 넓이 변경 감지)
    setupResizeObserver() {
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this._onSidebarLayoutChanged();
            }, 100);
        });

        this._bindStageSidebarLayout();
    },

    /**
     * 우측 aside#sidebar 실제 차지 너비(px). dx3rd-action-hud의 getBoundingClientRect()와 동일 기준.
     */
    _getSidebarWidthPx() {
        const side = document.getElementById('sidebar');
        if (!side) return 300;
        const r = side.getBoundingClientRect();
        if (r.width > 0) return Math.round(r.width);
        return 0;
    },

    /** 사이드바 폭·접기 등 변경 시 CSS 변수 반영 + 스테이지 켜짐이면 오버레이 DOM 갱신 */
    _onSidebarLayoutChanged() {
        this._syncStageOverlaySidebarVar();
        if (this._stageActive) {
            this._updateStageOverlay();
        }
    },

    /**
     * dx3rd-action-hud `_bindEnemyHudSidebarLayout` 와 동일 패턴:
     * ResizeObserver + collapse/expand/tab + 지연 재부착(ready 이후 sidebar 존재 대비).
     */
    _bindStageSidebarLayout() {
        if (this._stageSidebarLayoutBound) return;
        this._stageSidebarLayoutBound = true;

        const update = () => this._onSidebarLayoutChanged();

        // Resizing the compact composer must not restart dialogue typing.
        let frame;
        const measure = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = null;
                const overlay = document.getElementById('lichsoma-stage-overlay');
                if (overlay && !overlay.classList.contains('hidden')) this._measureStageSpace(overlay);
            });
        };
        const spaceObserver = new ResizeObserver(measure);
        const notificationsObserver = new MutationObserver(measure);
        let watched;
        const watchSpace = () => {
            const chat = document.getElementById('chat-notifications');
            if (chat !== watched) {
                watched = chat;
                notificationsObserver.disconnect();
                spaceObserver.disconnect();
                if (chat) {
                    notificationsObserver.observe(chat, {childList:true});
                    spaceObserver.observe(chat);
                }
            }
            measure();
        };
        watchSpace();
        Hooks.on('changeSidebarTab', watchSpace);
        Hooks.on('collapseSidebar', watchSpace);
        Hooks.on('lichsomaSpeakerStageVisibility', watchSpace);
        window.addEventListener('resize', measure);
        document.addEventListener('transitionend', event => {
            if (event.target.matches?.('#sidebar')) measure();
        });

        const attachRO = () => {
            const side = document.getElementById('sidebar');
            if (side && this._stageSidebarROElement === side) {
                update();
                return;
            }
            this._stageSidebarRO?.disconnect?.();
            this._stageSidebarRO = null;
            this._stageSidebarROElement = null;
            if (!side) {
                update();
                return;
            }
            this._stageSidebarRO = new ResizeObserver(update);
            this._stageSidebarRO.observe(side);
            this._stageSidebarROElement = side;
            update();
        };

        attachRO();
        requestAnimationFrame(() => {
            attachRO();
            update();
        });
        setTimeout(() => {
            attachRO();
            update();
        }, 250);

        Hooks.once('ready', () => {
            attachRO();
            update();
        });

        Hooks.on('collapseSidebar', update);
        Hooks.on('expandSidebar', update);
        Hooks.on('changeSidebarTab', update);
    },
};
