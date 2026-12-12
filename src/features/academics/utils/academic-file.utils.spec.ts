import { describe, expect, it, vi } from 'vitest';
import {
  cleanAcademicText,
  computeIiitSubjectCredits,
  getNextUpcomingExam,
  isProtectedCampusAssetUrl,
  normalizeAxiosApiPath,
  shouldProxyExternalAcademicUrl,
} from './academic-file.utils';
import { apiFetch, axiosInstance, clearApiGetCache } from '@/lib/api';
import {
  IIITNR_CSE_SEM1_SUBJECTS,
  IIITNR_ECE_SEM1_SUBJECTS,
} from '../data/academics.data';

describe('academic-file.utils & IIIT credits', () => {
  it('avoids double /api/api prefix when resolving internal asset paths', () => {
    expect(
      normalizeAxiosApiPath(
        'https://workspace-campus-api-s0d3.onrender.com/api/chat/files/doc-123.pdf',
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

  it('recognizes /api/chat/proxy-file as a protected asset path requiring bearer auth', () => {
    expect(
      isProtectedCampusAssetUrl(
        'https://workspace-campus-api-s0d3.onrender.com/api/chat/proxy-file?url=https%3A%2F%2Fres.cloudinary.com%2Fdemo%2Fraw%2Fupload%2Fsample.pdf',
      ),
    ).toBe(true);
    expect(
      isProtectedCampusAssetUrl('/chat/proxy-file?url=https%3A%2F%2Fexample.com%2Fa.pdf'),
    ).toBe(true);
    expect(
      isProtectedCampusAssetUrl('https://res.cloudinary.com/demo/image/upload/avatar.jpg'),
    ).toBe(false);
  });

  it('caches and deduplicates identical GET requests in apiFetch until invalidated', async () => {
    clearApiGetCache();
    const requestSpy = vi
      .spyOn(axiosInstance, 'request')
      .mockResolvedValue({ data: { ok: true } } as never);

    const [a, b] = await Promise.all([
      apiFetch<{ ok: boolean }>('/universities/subjects?branch=CSE&semester=1'),
      apiFetch<{ ok: boolean }>('/universities/subjects?branch=CSE&semester=1'),
    ]);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    expect(requestSpy).toHaveBeenCalledTimes(1);

    const cached = await apiFetch<{ ok: boolean }>(
      '/universities/subjects?branch=CSE&semester=1',
    );
    expect(cached.ok).toBe(true);
    expect(requestSpy).toHaveBeenCalledTimes(1);

    clearApiGetCache('/universities');
    await apiFetch<{ ok: boolean }>('/universities/subjects?branch=CSE&semester=1');
    expect(requestSpy).toHaveBeenCalledTimes(2);

    requestSpy.mockRestore();
  });
});
