import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAuthorsAdmin, getCategoriesAdmin, getPostByIdAdmin } from "@/lib/admin-data";
import { toLocalInputValue } from "@/lib/format";
import PostEditor from "@/components/admin/PostEditor";
import EditorSkeleton from "@/components/admin/EditorSkeleton";

export const metadata: Metadata = { title: "Editar nota" };

export default function EditPostPage({ params }: PageProps<"/admin/editar/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <EditPostEditor params={params} />
    </Suspense>
  );
}

async function EditPostEditor({ params }: { params: PageProps<"/admin/editar/[id]">["params"] }) {
  const { id } = await params;
  const [post, categories, authors] = await Promise.all([
    getPostByIdAdmin(id),
    getCategoriesAdmin(),
    getAuthorsAdmin(),
  ]);
  if (!post) notFound();

  return (
    <PostEditor
      key={post.id}
      post={post}
      categories={categories}
      authors={authors}
      defaultPublishedAt={toLocalInputValue(post.published_at)}
    />
  );
}
