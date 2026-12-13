import { useState, useRef } from 'react';
import { useCMS } from '../../context/CMSContext';
import { supabase } from '../../lib/supabase';

/**
 * ResumeUpload
 *
 * Shown only in edit mode (the contact section that used to host it is
 * not mounted, so the portfolio page places this in the resume modal
 * and the footer).
 *
 * 1. Uploads the PDF to the public Supabase Storage bucket `resume`,
 *    always as resume.pdf (upsert).
 * 2. Writes { fileName, url, lastUpdated } onto the site_content.resume
 *    column. A lastUpdated newer than the bundled file makes the modal
 *    use this object; until then /resume.pdf is what visitors get.
 *
 * Props:
 *   resume   — { fileName, url, lastUpdated }
 *   onSave   — async (newResume) => void
 */
export default function ResumeUpload({ resume, onSave }) {
  const { isAdmin } = useCMS();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef(null);

  if (!isAdmin) return null;

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!supabase) { setError('Supabase not configured'); return; }

    setUploading(true);
    setError(null);
    setSuccess(false);

    try {
      // Upload to 'resume' bucket, always as 'resume.pdf' (overwrite)
      const { error: uploadError } = await supabase.storage
        .from('resume')
        .upload('resume.pdf', file, { upsert: true, contentType: 'application/pdf' });

      if (uploadError) throw uploadError;

      // Public URL of the object we just replaced. The modal appends
      // lastUpdated as a query param so the iframe doesn't keep the old PDF.
      const { data } = supabase.storage.from('resume').getPublicUrl('resume.pdf');

      await onSave({
        fileName: file.name,
        url: data.publicUrl,
        lastUpdated: new Date().toISOString(),
      });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message || 'upload failed');
    } finally {
      setUploading(false);
      // Reset input so same file can be re-uploaded
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="cms-resume-upload">
      <div className="cms-resume-info">
        {resume?.fileName && (
          <span className="cms-resume-filename">
            current: {resume.fileName}
            {resume.lastUpdated && (
              <span className="cms-resume-date">
                {' '}· updated {new Date(resume.lastUpdated).toLocaleDateString()}
              </span>
            )}
          </span>
        )}
      </div>
      <label className="cms-upload-btn">
        {uploading ? 'uploading…' : success ? 'uploaded ✓' : 'replace resume ↑'}
        <input
          ref={fileRef}
          type="file"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={handleUpload}
          disabled={uploading}
        />
      </label>
      {error && <span className="cms-error">{error}</span>}
    </div>
  );
}
