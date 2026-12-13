import { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { cloneSkills, skillSignature } from '../../lib/content';

/**
 * EditableSkills
 *
 * Manages skill groups: languages, frameworks, infrastructure, aiml.
 * In view mode: renders comma/dot-separated lists exactly as before.
 * In edit mode: each tag gets an × remove button, plus an add input per group.
 *
 * The page paints the built-in fallback before Supabase responds. Draft
 * state has to follow the skills prop when that row arrives, otherwise
 * edit mode keeps showing (and then re-saves) the fallback list.
 *
 * Props:
 *   skills       — { languages: [], frameworks: [], infrastructure: [], aiml: [] }
 *   onSave       — async (newSkills) => void
 *   renderGroup  — (groupLabel, items) => ReactNode — how to render in view mode
 *   contentReady — false while the Supabase row is still loading
 */
export default function EditableSkills({ skills, onSave, renderGroup, contentReady = true }) {
  const { isAdmin } = useCMS();
  const incoming = skillSignature(skills);
  const [draft, setDraft] = useState(() => cloneSkills(skills));
  const [synced, setSynced] = useState(incoming);
  const [newSkill, setNewSkill] = useState({ languages: '', frameworks: '', infrastructure: '', aiml: '' });
  const [saving, setSaving] = useState(null); // which group is saving
  const [error, setError] = useState(null);

  // Sync during render so the first paint after the row loads already
  // shows the saved tags, not the fallback captured at mount.
  if (incoming !== synced && saving === null) {
    setSynced(incoming);
    setDraft(cloneSkills(skills));
  }

  const groups = [
    { key: 'languages', label: 'languages' },
    { key: 'frameworks', label: 'frameworks' },
    { key: 'infrastructure', label: 'infrastructure' },
    { key: 'aiml', label: 'ai / ml' },
  ];

  if (!isAdmin || !contentReady) {
    return <>{groups.map(({ key, label }) => renderGroup(label, skills[key] || []))}</>;
  }

  const saveGroup = async (key, newList) => {
    const updated = { ...draft, [key]: newList };
    setSaving(key);
    setError(null);
    try {
      await onSave(updated);
      setDraft(updated);
    } catch (err) {
      setError(err.message || 'could not save skills');
    } finally {
      setSaving(null);
    }
  };

  const removeSkill = (key, index) => {
    const updated = (draft[key] || []).filter((_, i) => i !== index);
    saveGroup(key, updated);
  };

  const addSkill = async (key) => {
    const val = newSkill[key].trim();
    if (!val) return;
    const updated = [...(draft[key] || []), val];
    await saveGroup(key, updated);
    setNewSkill((prev) => ({ ...prev, [key]: '' }));
  };

  return (
    <>
      {groups.map(({ key, label }) => (
        <div key={key} className="skill-group">
          <div className="skill-group-label">{label}</div>
          <div className="skill-items cms-skills-edit">
            {(draft[key] || []).map((skill, i) => (
              <span key={`${skill}-${i}`} className="cms-skill-tag">
                {skill}
                <button
                  className="cms-skill-remove"
                  onClick={() => removeSkill(key, i)}
                  disabled={saving === key}
                  title="remove"
                >
                  ×
                </button>
              </span>
            ))}
            <span className="cms-skill-add-row">
              <input
                className="cms-text-input cms-skill-input"
                value={newSkill[key]}
                onChange={(e) => setNewSkill((prev) => ({ ...prev, [key]: e.target.value }))}
                placeholder="add skill"
                onKeyDown={(e) => { if (e.key === 'Enter') addSkill(key); }}
                disabled={saving === key}
              />
              <button
                className="cms-add-btn"
                onClick={() => addSkill(key)}
                disabled={saving === key || !newSkill[key].trim()}
              >
                +
              </button>
            </span>
          </div>
        </div>
      ))}
      {error && <span className="cms-error">{error}</span>}
    </>
  );
}
