import './lib/env';
import { appendFileSync } from 'node:fs';
import { db } from '../src/lib/firebase';
import { SITE } from '../src/lib/site.config';
import { getBaseUrl } from '../src/lib/site-url';
import { localePath, type Lang } from '../src/lib/i18n';
import { ARTICLES_COLLECTION, KEYWORDS_COLLECTION } from '../src/lib/collections';
import type { Article, KeywordEntry, TranslatedArticle } from '../src/lib/types';
import { saveArticle, saveTranslation, markPublished } from './lib/store';
import { revalidateSite } from './lib/revalidate';

// 미리 써 둔 글(staged_{site} 컬렉션)을 order 순서대로 --count편 공개한다.
// 해당 키워드는 status='local'이라 일반 발행 크론이 가져가지 않는다.
const STAGED = `staged_${SITE.key}`;

async function main() {
  const count = Number(process.argv.find(a => a.startsWith('--count='))?.split('=')[1] || 1);
  const snap = await db.collection(STAGED).where('released', '==', false).select('order').get();
  const ids = snap.docs.sort((a, b) => a.data().order - b.data().order).slice(0, count).map(d => d.id);
  console.log(`[release] waiting ${snap.size}, releasing ${ids.length}`);

  for (const id of ids) {
    const ref = db.collection(STAGED).doc(id);
    const s = (await ref.get()).data() as { keywordId: string; article: Article; translations: TranslatedArticle[] };
    const now = new Date().toISOString();
    if ((await db.collection(ARTICLES_COLLECTION).doc(s.article.slug).get()).exists) {
      console.log(`[release] skip ${id}: article already exists`);
      await ref.update({ released: true, releasedAt: now, skipped: true });
      continue;
    }
    const article: Article = { ...s.article, publishedAt: now };
    await saveArticle(article);
    for (const t of s.translations) await saveTranslation({ ...t, publishedAt: now });
    const kw = (await db.collection(KEYWORDS_COLLECTION).doc(s.keywordId).get()).data() as KeywordEntry;
    await markPublished({ ...kw, id: s.keywordId }, now);
    await ref.update({ released: true, releasedAt: now });
    appendFileSync('.indexnow-pending.txt',
      [`${getBaseUrl()}/${article.slug}`, ...s.translations.map(t => `${getBaseUrl()}${localePath(t.lang as Lang, article.slug)}`)].join('\n') + '\n');
    console.log(`[release] published ${article.slug} (+${s.translations.length} translations)`);
  }
  if (ids.length) await revalidateSite();
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
