import type { Metadata } from "next";
import { Suspense } from "react";
import { getAuthorsAdmin, getCategoriesAdmin } from "@/lib/admin-data";
import { toLocalInputValue } from "@/lib/format";
import PostEditor from "@/components/admin/PostEditor";
import EditorSkeleton from "@/components/admin/EditorSkeleton";

export const metadata: Metadata = { title: "Nueva nota" };

export default function NewPostPage() {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <NewPostEditor />
    </Suspense>
  );
}

async function NewPostEditor() {
  const [categories, authors] = await Promise.all([getCategoriesAdmin(), getAuthorsAdmin()]);
  return (
    <PostEditor
      post={null}
      categories={categories}
      authors={authors}
      defaultPublishedAt={toLocalInputValue(new Date().toISOString())}
    />
  );
}
