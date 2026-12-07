import { Chip, Skeleton, StateMessage, Text, Toast } from '@mtaani/design-system/native';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useAuth } from './AuthProvider';

export type LegalId = 'terms' | 'privacy';

/** `GET /v1/public/legal/:id`. */
export interface LegalDocument {
  id: LegalId;
  title: string;
  version: string;
  status: 'draft' | 'approved';
  legalEntityName: string | null;
  updatedOn: string;
  markdown: string;
}

/** Splits `**bold**` runs. */
function inline(text: string, key: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <Text key={`${key}-${i}`} weight={700}>{part.slice(2, -2)}</Text> : part.replace(/`/g, ''),
  );
}

/** The small subset of Markdown the legal drafts use: headings, bullet lists, bold, block quotes, paragraphs. */
export function LegalMarkdown({ markdown }: { markdown: string }) {
  const blocks = markdown.split(/\n{2,}/);
  return (
    <View className="gap-3">
      {blocks.map((block, b) => {
        const lines = block.split('\n').filter((l) => l.trim() !== '');
        if (lines.length === 0) return null;
        const first = lines[0] ?? '';
        if (/^#{1,3} /.test(first)) {
          const level = first.match(/^#+/)?.[0].length ?? 2;
          return (
            <View key={b} className="gap-2">
              <Text variant={level === 1 ? 'title' : 'heading'} accessibilityRole="header">{first.replace(/^#+ /, '')}</Text>
              {lines.length > 1 ? <Text color="ink2">{inline(lines.slice(1).join(' '), `${b}`)}</Text> : null}
            </View>
          );
        }
        if (first.startsWith('> ')) return null; // the draft notice is shown as a banner instead
        if (lines.every((l) => /^\s*- /.test(l))) {
          return (
            <View key={b} className="gap-[6px]">
              {lines.map((l, i) => (
                <View key={i} className="flex-row gap-2" style={{ paddingLeft: l.startsWith('  ') ? 16 : 0 }}>
                  <Text color="ink2">•</Text>
                  <Text color="ink2" style={{ flex: 1 }}>{inline(l.replace(/^\s*- /, ''), `${b}-${i}`)}</Text>
                </View>
              ))}
            </View>
          );
        }
        return <Text key={b} color="ink2">{inline(lines.join(' '), `${b}`)}</Text>;
      })}
    </View>
  );
}

/** CP-14 Terms & Privacy reader. The text comes from the server; while it is a draft the banner says so. */
export function LegalReader({ initial = 'terms' }: { initial?: LegalId }) {
  const { api } = useAuth();
  const [id, setId] = useState<LegalId>(initial);
  const [doc, setDoc] = useState<LegalDocument | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (which: LegalId) => {
    setDoc(null);
    setFailed(false);
    const { data, error } = await api.GET('/v1/public/legal/{id}', { params: { path: { id: which } } });
    if (error || !data) setFailed(true);
    else setDoc(data as LegalDocument);
  }, [api]);
  useEffect(() => {
    void load(id);
  }, [id, load]);

  return (
    <ScrollView contentContainerClassName="gap-[14px] bg-bg px-5 py-4">
      <View className="flex-row gap-2">
        <Chip label="Terms" selected={id === 'terms'} onPress={() => setId('terms')} />
        <Chip label="Privacy" selected={id === 'privacy'} onPress={() => setId('privacy')} />
      </View>
      {failed ? <StateMessage title="Couldn’t load this document" body="Check your connection and try again." actionLabel="Try again" onAction={() => void load(id)} /> : null}
      {!doc && !failed ? (
        <View className="gap-3">
          <Skeleton height={24} width="70%" />
          <Skeleton height={200} />
        </View>
      ) : null}
      {doc ? (
        <>
          {doc.status === 'draft' ? <Toast tone="warn" title="Draft." body="Awaiting review by Kenyan legal counsel. Not yet an approved legal document." /> : null}
          <Text variant="caption" color="ink3">Version {doc.version} · Updated {doc.updatedOn}</Text>
          <LegalMarkdown markdown={doc.markdown} />
        </>
      ) : null}
    </ScrollView>
  );
}
