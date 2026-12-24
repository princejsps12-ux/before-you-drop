import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Results } from '../../../../components/Results.tsx';
import { Shell } from '../../../../components/Shell.tsx';
import { isStudentId } from '../../../../lib/demo.ts';

export const metadata: Metadata = { title: 'All options' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ResultsPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isStudentId(id)) notFound();
  const { drop } = await searchParams;
  return <Shell place="product"><Results id={id} drop={typeof drop === 'string' ? drop.split(',').filter(Boolean) : null} /></Shell>;
}
