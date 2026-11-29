import { listRules } from 'rpgterm-engine'
import { useStore } from '../model/store'
import { useT } from '../i18n'

const SECURITY = ['minimum', 'average', 'exceptional', 'maximum']

type Rules = { system: string; [key: string]: string | number }

// scenario.json `rules`: the rules profile (rpgterm-engine) and the default
// level of locked files without their own. Profiles the host registers (e.g. a
// private one) are typed by id; the built-in ones come from the engine.
export function RulesEditor() {
  const t = useT()
  const rules = useStore((s) => s.project.meta.rules as Rules | undefined)
  const setMeta = useStore((s) => s.setMeta)
  const profiles = listRules()

  const patch = (key: string, value: string | number | undefined) => {
    const next: Record<string, string | number> = { ...(rules ?? { system: '' }) }
    if (value === undefined || value === '') delete next[key]
    else next[key] = value
    // No system, no profile: drop the whole block.
    setMeta({ rules: next.system ? (next as Rules) : undefined })
  }

  return (
    <>
      <div className="form-row">
        <label>system</label>
        <input
          type="text"
          list="rules-profiles"
          value={rules?.system ?? ''}
          placeholder={profiles.map((p) => p.id).join(', ')}
          onChange={(e) => patch('system', e.target.value.trim())}
        />
        <datalist id="rules-profiles">
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </datalist>
        <div className="help">
          {t(
            'Perfil que converte o nível de cada arquivo em DC e mostra a rolagem nos prompts. Vazio = sem perfil.',
            'Profile that turns each file’s level into DCs and shows the roll on prompts. Empty = no profile.'
          )}
        </div>
      </div>
      {rules?.system && (
        <>
          <div className="form-row">
            <label>{t('segurança padrão (d20modern)', 'default security (d20modern)')}</label>
            <select value={String(rules.security ?? '')} onChange={(e) => patch('security', e.target.value)}>
              <option value="">{t('(nenhuma)', '(none)')}</option>
              {SECURITY.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>{t('calibre padrão', 'default caliber')}</label>
            <input
              type="number"
              min={1}
              value={rules.caliber == null ? '' : String(rules.caliber)}
              onChange={(e) => patch('caliber', e.target.value === '' ? undefined : Number(e.target.value))}
            />
            <div className="help">
              {t('Vale para arquivos bloqueados sem nível próprio.', 'Applies to locked files without their own level.')}
            </div>
          </div>
        </>
      )}
    </>
  )
}
