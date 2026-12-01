import { LoginForm } from "@/components/forms/LoginForm";
import { Card, CardBody } from "@/components/ui/Card";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-center text-2xl font-semibold tracking-tight">CRM</h1>
        <Card>
          <CardBody>
            <LoginForm />
          </CardBody>
        </Card>
      </div>
    </main>
  );
}
