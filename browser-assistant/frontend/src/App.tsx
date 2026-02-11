import { useState } from "react";
import type { PageId } from "./types";
import { Layout } from "./components/Layout";
import { AssistantPage } from "./pages/AssistantPage";
import { GamesPage } from "./pages/GamesPage";
import { CommunityPage } from "./pages/CommunityPage";

const PAGE_COMPONENTS: Record<PageId, () => React.JSX.Element> = {
  assistant: AssistantPage,
  games: GamesPage,
  community: CommunityPage,
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>("assistant");

  const PageComponent = PAGE_COMPONENTS[currentPage];

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      <PageComponent />
    </Layout>
  );
}
