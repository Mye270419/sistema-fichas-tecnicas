import { redirect } from 'next/navigation';

export async function GET(_request: Request, { params }: {
  params: Promise<{ entry: string[] }>;
}) {
  const { entry } = await params;
  if (entry[0] === 'api' || entry[0] === '_next' || entry.some((segment) => segment.includes('.'))) {
    return new Response(null, { status: 404 });
  }

  redirect('/');
}
