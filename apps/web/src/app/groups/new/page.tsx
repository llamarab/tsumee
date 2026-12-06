import { pageTitleText } from "@/lib/textStyles";
import PageContainer from "@/components/PageContainer";
import CreateGroupForm from "./CreateGroupForm";

// グループを新しく作るページ。サイドバーの「グループ」の＋ボタン →「作成」から開く
export default function NewGroupPage() {
  return (
    <PageContainer size="narrow">
      <h1 className={`${pageTitleText} mb-4`}>グループの作成</h1>
      <CreateGroupForm />
    </PageContainer>
  );
}
