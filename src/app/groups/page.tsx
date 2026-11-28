import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "cn";
import { articleField, fieldText } from "@/lib/articleStyles";
import PageContainer from "@/components/PageContainer";
import CreateGroupForm from "./CreateGroupForm";
import { goToInviteCode } from "./actions";

// サイドバーの「グループ」から開くページ。グループを新しく作る・招待コードで参加する、をここにまとめる
export default function GroupsPage() {
  return (
    <PageContainer size="narrow">
      <section>
        <h1 className="text-xl/snug mb-4">新しいグループを作る</h1>
        <CreateGroupForm />
      </section>

      <section className="mt-10 border-t border-border pt-10">
        <h2 className="text-xl/snug mb-4">招待コードで参加する</h2>
        <form action={goToInviteCode} className="grid gap-4">
          <div>
            <Label htmlFor="code" className="sr-only">招待コード</Label>
            <Input
              type="text"
              id="code"
              name="code"
              required
              placeholder="招待コード"
              className={cn(articleField, fieldText)}
            />
          </div>
          <Button type="submit">参加する</Button>
        </form>
      </section>
    </PageContainer>
  );
}
