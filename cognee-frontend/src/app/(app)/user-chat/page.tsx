import UserChatDashboard from "./UserChatDashboard";

export const metadata = {
  title: "Multi-User Chat | Cognee",
  description: "Create custom users, assign stable IDs, and chat with user-scoped AI memory context in Cognee.",
};

export default function Page() {
  return <UserChatDashboard />;
}
