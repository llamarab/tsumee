import PageContainer from "@/components/PageContainer";
import CreateGroupForm from "./CreateGroupForm";

// グループを新しく作るページ。サイドバーの「グループ」の＋ボタン →「作成」から開く
export default function NewGroupPage() {
  return (
    <PageContainer size="narrow">
      <h1 className="mb-4 text-xl/snug">新しいグループを作る</h1>
      <CreateGroupForm />
    </PageContainer>
  );
}
