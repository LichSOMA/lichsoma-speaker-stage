import {monitorFontPreview,prepareFontSave} from '../../lichsoma-speaker-selector/scripts/lichsoma-font-validation.js';
import { slotCSS, buildFonts, formatFonts, slots, googleFamily } from '../../lichsoma-speaker-selector/scripts/lichsoma-font-profiles.js';

const stageId = 'lichsoma-speaker-stage';
const profileKey = 'dialogueProfilesV1';
const roles = {
    characterName: { size:36, min:32, max:50, selector:'#lichsoma-stage-overlay .character-name' },
    dialogue: { size:24, min:12, max:36, selector:'#lichsoma-stage-overlay .dialogue-content' }
};
const label = key => game.i18n.localize('SPEAKERSTAGE.Typography.' + key);
const shared = key => game.i18n.localize('SPEAKERSELECTOR.FontEditor.' + key);
const setting = key => game.settings.get(stageId, key);

function readStageFonts() {
    const saved = setting(profileKey);
    const draft = { ruby: saved.ruby ?? 60 };
    for (const role of Object.keys(roles)) {
        draft[role] = {
            base: setting(role + 'WebfontCSS'), size: setting(role + 'FontSize'),
            ...saved[role]
        };
    }
    return draft;
}

// The Selector's single-sample compiler accepts a standalone role. Scope
// every generated rule to this stage region, keeping font imports at the top.
function stageCss(draft, role, selector) {
    const css = buildFonts(draft, role)
        .replace(/^\.lss-sample/gm, selector)
        .replace(/^\[data-lss-script=/gm, selector + ' [data-lss-script=');
    return css + '\n' + selector + '{font-size:' + draft[role].size + 'px !important}';
}

export function applyStageFonts() {
    const draft = readStageFonts();
    for (const [role, spec] of Object.entries(roles)) {
        const id = 'lichsoma-stage-font-' + role;
        const style = document.getElementById(id) ?? document.createElement('style');
        style.id = id;
        style.textContent = stageCss(draft, role, spec.selector);
        if (!style.isConnected) document.head.append(style);
    }
}

export function registerStageFonts() {
    for (const [role,spec] of Object.entries(roles)) {
        for (const [suffix,type,value] of [['WebfontCSS',String,''],['FontSize',Number,spec.size]]) {
            game.settings.register(stageId, role + suffix, {
                type, scope:'world', config:false, restricted:true, default:value, onChange:applyStageFonts
            });
        }
    }
    game.settings.register(stageId, profileKey, {
        type:Object, scope:'world', config:false, restricted:true, default:{}, onChange:applyStageFonts
    });
    game.settings.registerMenu(stageId, 'dialogueTypography', {
        name:label('name'), label:shared('edit'), hint:label('hint'), restricted:true,
        icon:'fas fa-font', type:StageFontEditor
    });
}

class StageFontEditor extends LichsomaSpeakerStageCompat.ApplicationV2 {
    static DEFAULT_OPTIONS = {
        id:'lichsoma-stage-typography', classes:['lss-font-editor'], tag:'div',
        window:{title:'SPEAKERSTAGE.Typography.name',resizable:true}, position:{width:740,height:690}
    };

    async _renderHTML() {
        const draft = readStageFonts(), initial = JSON.stringify(draft);
        let revision=0;
        let role = 'dialogue', slot = 'base', timer;
        const panel = document.createElement('div');
        panel.className = 'lss-panel';
        panel.innerHTML = `
            <nav>${['dialogue','characterName','ruby'].map(k=>'<button data-role="'+k+'">'+(k==='ruby'?shared(k):label(k))+'</button>').join('')}</nav>
            <section></section><div class="lss-row"><b>${shared('preview')}</b><small role="status"></small></div><div class="lss-proof"></div>
            <footer><button data-reset>${shared('reset')}</button><button data-cancel>${shared('cancel')}</button>
            <button data-save><i class="fas fa-check"></i> ${shared('save')}</button></footer>`;
        const find = s => panel.querySelector(s);
        function preview() {
            clearTimeout(timer);
            const serial=++revision;
            const current = role === 'ruby' ? 'dialogue' : role;
            const frame = document.createElement('iframe');
            frame.title = shared('preview');
            frame.setAttribute('sandbox','allow-same-origin');
            frame.onload = () => {
                const doc = frame.contentDocument;
                if (!doc || serial!==revision) return;
                const style = doc.createElement('style');
                style.textContent = stageCss(draft,current,'.lss-sample') +
                    '\nbody{color:#f1f8ff;margin:0;font-family:system-ui,sans-serif;line-height:1.8;overflow-wrap:anywhere}';
                monitorFontPreview(find('[role=status]'),doc,style,slotCSS(draft[current],slot),slot,googleFamily,()=>serial===revision);
                doc.head.append(style);
                doc.body.innerHTML = '<div class="lss-sample">' + (current==='characterName'
                    ? '다테야마 아야메　Ayame 01<br>立山あやめ　𠮷田'
                    : '오후 5시, 東京駅で待つ。<br>늦지 마 ㅋㅋ<br><ruby class="lichsoma-ruby">츠바메가에시<rt>燕返し</rt></ruby>　Case No. 27') + '</div>';
                formatFonts(doc.body.firstChild,true);
            };
            find('.lss-proof').replaceChildren(frame);
        }
        function draw() {
            panel.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role===role));
            const area = find('section');
            if (role === 'ruby') {
                area.innerHTML = `<label>${shared('rubySize')} <input type="range" min="50" max="80" value="${draft.ruby}"><output>${draft.ruby}%</output></label><p>${shared('rubyHint')}</p>`;
                find('input').oninput = e => {
                    draft.ruby = Number(e.target.value);
                    find('output').value = draft.ruby+'%';
                    preview();
                };
            } else {
                const item = draft[role], spec = roles[role];
                area.innerHTML = `
                  <div class="lss-row">
                    <label>${shared('size')} <input type="number" min="${spec.min}" max="${spec.max}" value="${item.size}"> px</label>
                    <label>${shared('weight')} <select data-key="weight"><option value="">${shared('auto')}</option>${Array.from({length:9},(_,i)=>'<option>'+(i+1)*100+'</option>').join('')}</select></label>
                    <label>${shared('style')} <select data-key="style"><option value="">${shared('auto')}</option><option value="normal">${shared('normal')}</option><option value="italic">${shared('italic')}</option></select></label>
                  </div>
                  <div class="lss-row lss-slots">${slots.map(k=>'<button data-slot="'+k+'">'+shared(k)+'</button>').join('')}</div>
                  <small>${shared('cssHint')}</small><label data-link hidden><input type="checkbox">${shared("hanSameAsJa")}</label><textarea spellcheck="false"></textarea>`;
                const css = find('textarea');
                const link = find('[data-link]'), toggle = link.querySelector('input');
                toggle.checked = !!item.hanSameAsJa;
                toggle.onchange = () => {item.hanSameAsJa=toggle.checked;selectSlot(slot);preview()};
                function selectSlot(key) {
                    slot = key;
                    link.hidden = key !== 'han';
                    link.style.display = link.hidden ? 'none' : 'flex';
                    area.querySelector('small').hidden = !link.hidden;
                    css.disabled = !link.hidden && toggle.checked;
                    css.value = slotCSS(item,key);
                    css.setAttribute('aria-label',shared(key)+' CSS');
                    area.querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.slot===key));
                }
                selectSlot(slot);
                area.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{selectSlot(b.dataset.slot);preview()});
                css.oninput = () => { revision++; find('[role=status]').textContent=shared('checking'); item[slot]=css.value; clearTimeout(timer); timer=setTimeout(preview,250); };
                find('input').onchange = e => {
                    item.size = Math.max(spec.min,Math.min(spec.max,Math.round(Number(e.target.value)||spec.size)));
                    e.target.value = item.size;
                    preview();
                };
                area.querySelectorAll('select').forEach(el=>{
                    el.value=item[el.dataset.key]||'';
                    el.onchange=()=>{item[el.dataset.key]=el.value;preview()};
                });
            }
            preview();
        }
        panel.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>{role=b.dataset.role;slot='base';draw()});
        find('[data-reset]').onclick=()=>{
            draft[role]=role==='ruby'?60:{size:roles[role].size,weight:'',style:'',...Object.fromEntries(slots.map(k=>[k,'']))};
            draw();
        };
        find('[data-cancel]').onclick=()=>this.close();
        find('[data-save]').onclick=async()=>{
            if (initial!==JSON.stringify(readStageFonts())) return ui.notifications.warn(shared('conflict'));
            const save=find('[data-save]');
            if (!prepareFontSave(draft,Object.keys(roles),slots,JSON.parse(initial),(r,s)=>{role=r;slot=s;draw()})) return;
            save.disabled=true;
            try {
                await game.settings.set(stageId,profileKey,draft);
                await this.close();
            } catch(error) {
                save.disabled=false;
                ui.notifications.error(game.i18n.localize('SPEAKERSTAGE.Settings.WebfontCSS.SaveError'));
                console.error(error);
            }
        };
        draw();
        return panel;
    }

    _replaceHTML(result,content) { content.replaceChildren(result); }
}
