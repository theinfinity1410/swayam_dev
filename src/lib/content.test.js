import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  cloneSkills,
  isMissingColumnError,
  mergeSkills,
  mergeStats,
  resolveResume,
  resolveSectionList,
  resumeFrameSrc,
  shouldAppendPlus,
  withPlusSuffix,
} from './content.js';

const fallbackSkills = {
  languages: ['Python', 'C'],
  frameworks: ['FastAPI', 'Gin'],
  infrastructure: ['AWS'],
  aiml: ['HuggingFace', 'Pinecone'],
};

describe('mergeSkills', () => {
  it('keeps a saved category even when tags were removed from the fallback', () => {
    const saved = {
      languages: ['Python', 'TypeScript', 'SQL'],
      frameworks: ['FastAPI', 'Flask'],
      infrastructure: ['AWS', 'GCP'],
      aiml: ['LangChain', 'Evals'],
    };
    const merged = mergeSkills(fallbackSkills, saved);
    assert.deepEqual(merged.languages, ['Python', 'TypeScript', 'SQL']);
    assert.equal(merged.languages.includes('C'), false);
    assert.equal(merged.frameworks.includes('Gin'), false);
    assert.equal(merged.aiml.includes('HuggingFace'), false);
  });

  it('fills only categories the row does not have', () => {
    const merged = mergeSkills(fallbackSkills, { languages: ['Go'] });
    assert.deepEqual(merged.languages, ['Go']);
    assert.deepEqual(merged.frameworks, fallbackSkills.frameworks);
  });

  it('parses a stringified skills object instead of keeping the fallback', () => {
    const saved = JSON.stringify({
      languages: ['Rust'],
      frameworks: ['Axum'],
      infrastructure: ['Fly'],
      aiml: ['Ollama'],
    });
    const merged = mergeSkills(fallbackSkills, saved);
    assert.deepEqual(merged.languages, ['Rust']);
    assert.equal(merged.aiml.includes('Pinecone'), false);
  });

  it('falls back when nothing usable was stored', () => {
    assert.equal(mergeSkills(fallbackSkills, null), fallbackSkills);
    assert.equal(mergeSkills(fallbackSkills, 'not json'), fallbackSkills);
    assert.equal(mergeSkills(fallbackSkills, ['Python']), fallbackSkills);
  });
});

describe('mergeStats', () => {
  const fallback = {
    yearsExperience: '100+',
    yearsExperienceLabel: 'b2b businesses onboarded',
    recordsProcessed: '105+',
    recordsProcessedLabel: 'production tenants served',
    projectsBuilt: '99.27%',
    projectsBuiltLabel: 'pension forecast accuracy',
  };

  it('keeps saved numbers and fills labels the row never had', () => {
    const merged = mergeStats(fallback, {
      yearsExperience: '2',
      recordsProcessed: '15M+',
      projectsBuilt: '10',
    });
    assert.equal(merged.yearsExperience, '2');
    assert.equal(merged.projectsBuilt, '10');
    assert.equal(merged.projectsBuiltLabel, 'pension forecast accuracy');
    assert.equal(merged.yearsExperienceLabel, 'b2b businesses onboarded');
  });

  it('keeps a label the editor saved', () => {
    const merged = mergeStats(fallback, {
      projectsBuilt: '99.27%',
      projectsBuiltLabel: 'forecast accuracy',
    });
    assert.equal(merged.projectsBuiltLabel, 'forecast accuracy');
    assert.equal(merged.recordsProcessed, '105+');
  });
});

describe('withPlusSuffix', () => {
  it('appends + only when the value does not already end in + or %', () => {
    assert.equal(withPlusSuffix('10'), '10+');
    assert.equal(withPlusSuffix('100+'), '100+');
    assert.equal(withPlusSuffix('99.27%'), '99.27%');
    assert.equal(withPlusSuffix(' 15M+ '), '15M+');
    assert.equal(withPlusSuffix(''), '');
    assert.equal(shouldAppendPlus('10'), true);
    assert.equal(shouldAppendPlus('100+'), false);
    assert.equal(shouldAppendPlus('99.27%'), false);
  });
});

describe('resolveResume', () => {
  const bundled = {
    fileName: 'Swayam_Gosavi_AI_Resume.pdf',
    url: '/resume.pdf',
    lastUpdated: '2026-12-13T00:00:00.000Z',
  };

  it('uses the bundled file when the stored resume is older', () => {
    const resolved = resolveResume(bundled, {
      fileName: 'old.pdf',
      url: 'https://example.supabase.co/storage/v1/object/public/resume/resume.pdf',
      lastUpdated: '2026-07-20T17:25:24.991Z',
    });
    assert.equal(resolved.url, '/resume.pdf');
    assert.equal(resolved.fileName, 'Swayam_Gosavi_AI_Resume.pdf');
  });

  it('uses a newer admin upload', () => {
    const resolved = resolveResume(bundled, {
      fileName: 'new-upload.pdf',
      url: 'https://example.supabase.co/storage/v1/object/public/resume/resume.pdf',
      lastUpdated: '2026-12-14T12:00:00.000Z',
    });
    assert.equal(resolved.url, 'https://example.supabase.co/storage/v1/object/public/resume/resume.pdf');
    assert.equal(resolved.fileName, 'new-upload.pdf');
  });

  it('adds a cache-busting query from lastUpdated', () => {
    const src = resumeFrameSrc({
      url: '/resume.pdf',
      lastUpdated: '2026-12-13T00:00:00.000Z',
    });
    assert.equal(src, `/resume.pdf?v=${Date.parse('2026-12-13T00:00:00.000Z')}`);
  });
});

describe('resolveSectionList', () => {
  it('prefers the column, then seo._extra, then the fallback', () => {
    assert.deepEqual(
      resolveSectionList({ open_source: [{ id: 'a' }] }, 'open_source', []),
      [{ id: 'a' }],
    );
    assert.deepEqual(
      resolveSectionList(
        { seo: { title: 't', _extra: { stealth_startup: [{ id: 'v' }] } } },
        'stealth_startup',
        [],
      ),
      [{ id: 'v' }],
    );
    assert.deepEqual(resolveSectionList({ seo: { title: 't' } }, 'open_source', ['fallback']), ['fallback']);
  });

  it('does not let a null column hide a list parked in seo._extra', () => {
    const row = { open_source: null, seo: { _extra: { open_source: [{ id: 'pr' }] } } };
    assert.deepEqual(resolveSectionList(row, 'open_source', []), [{ id: 'pr' }]);
  });
});

describe('isMissingColumnError', () => {
  it('recognises postgres 42703 and postgrest schema-cache misses', () => {
    assert.equal(isMissingColumnError({ code: '42703', message: 'column site_content.stealth_startup does not exist' }), true);
    assert.equal(isMissingColumnError({ code: 'PGRST204', message: "Could not find the 'open_source' column of 'site_content' in the schema cache" }), true);
    assert.equal(isMissingColumnError({ code: '23514', message: 'check violation' }), false);
    assert.equal(isMissingColumnError(null), false);
  });
});

describe('cloneSkills', () => {
  it('copies category arrays so later edits do not mutate the source', () => {
    const source = { languages: ['Go'], frameworks: [], infrastructure: [], aiml: [] };
    const copy = cloneSkills(source);
    copy.languages.push('SQL');
    assert.deepEqual(source.languages, ['Go']);
  });
});
