import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MyClasses } from '../../../components/MyClasses.tsx';
import { Shell } from '../../../components/Shell.tsx';
import { isStudentId, STUDENT_IDS } from '../../../lib/demo.ts';

export const metadata: Metadata = { title: 'My classes' };
export const generateStaticParams = () => STUDENT_IDS.map((id) => ({ id }));

export default async function ClassesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isStudentId(id)) notFound();
  return <Shell place="college"><MyClasses id={id} /></Shell>;
}
