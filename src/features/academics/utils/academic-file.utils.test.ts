import { describe, expect, it } from 'vitest';
import {
  cleanAcademicText,
  computeIiitSubjectCredits,
  getNextUpcomingExam,
  normalizeAxiosApiPath,
  shouldProxyExternalAcademicUrl,
} from './academic-file.utils';
import {
  IIITNR_CSE_SEM1_SUBJECTS,
  IIITNR_ECE_SEM1_SUBJECTS,
} from '../data/academics.data';

describe('academic-file.utils & IIIT credits', () => {
  it('avoids double /api/api prefix when resolving internal asset paths', () => {
    expect(
      normalizeAxiosApiPath(
        'https://workspace-campus-api.onrender.com/api/chat/files/doc-123.pdf',
      ),
    ).toBe('/chat/files/doc-123.pdf');
    expect(normalizeAxiosApiPath('/api/chat/files/banner-1.jpg')).toBe(
      '/chat/files/banner-1.jpg',
    );
  });

  it('strips numeric preheader garbage and HTML tags cleanly', () => {
    const cleaned = cleanAcademicText(
      'Notice&#8199;&#65279;&#847; &quot;Mid-Sem&quot;&nbsp;Exam<br>Room 138',
    );
    expect(cleaned).not.toContain('&#8199;');
    expect(cleaned).toContain('"Mid-Sem" Exam');
    expect(cleaned).toContain('Room 138');
  });

  it('keeps IIIT Sem 1 CSE and ECE totals at exactly 22 credits', () => {
    const cseTotal = IIITNR_CSE_SEM1_SUBJECTS.reduce(
      (sum, s) => sum + s.credits,
      0,
    );
    const eceTotal = IIITNR_ECE_SEM1_SUBJECTS.reduce(
      (sum, s) => sum + s.credits,
      0,
    );
    expect(cseTotal).toBe(22);
    expect(eceTotal).toBe(22);
    expect(
      IIITNR_CSE_SEM1_SUBJECTS.reduce(
        (sum, s) => sum + computeIiitSubjectCredits(s.name, s.code, s.classesPerWeek),
        0,
      ),
    ).toBe(22);
  });

  it('selects the next future exam rather than past completed exams', () => {
    const next = getNextUpcomingExam([
      { id: '1', subject: 'Old Quiz', dateStr: '2020-01-01' },
      { id: '2', subject: 'Upcoming End-Sem', dateStr: '2099-12-10' },
      { id: '3', subject: 'Later Exam', dateStr: '2099-12-20' },
    ]);
    expect(next?.id).toBe('2');
  });

  it('routes Cloudinary raw PDFs and cross-origin Drive downloads through proxy', () => {
    expect(
      shouldProxyExternalAcademicUrl(
        'https://res.cloudinary.com/ddsqb8zgq/raw/upload/v1796772924/northstar/chat/pdf/diyipryztojixxtk2z2t.pdf',
        false,
      ),
    ).toBe(true);
    expect(
      shouldProxyExternalAcademicUrl(
        'https://drive.google.com/file/d/1AbC/view',
        true,
      ),
    ).toBe(true);
    expect(
      shouldProxyExternalAcademicUrl('https://res.cloudinary.com/demo/image/upload/avatar.jpg', false),
    ).toBe(false);
  });
});
