import { useEffect, useState } from "react";
import ServiceChatListPage from "./ServiceChatListPage.jsx";
import ServiceChatDetailPage from "./ServiceChatDetailPage.jsx";

function chatIdFromPath(slug) {
  const match = window.location.pathname.match(new RegExp(`^/admin/${slug}/(\\d+)/?$`));
  return match ? Number(match[1]) : null;
}

export default function ServiceChatsPage({ token, isSuper, slug, service, title }) {
  const [chatId, setChatId] = useState(() => chatIdFromPath(slug));
  const [listState, setListState] = useState({ search: "", page: 1 });

  useEffect(() => {
    const syncPath = () => setChatId(chatIdFromPath(slug));
    window.addEventListener("popstate", syncPath);
    window.addEventListener("bholavashi:portal-navigate", syncPath);
    return () => {
      window.removeEventListener("popstate", syncPath);
      window.removeEventListener("bholavashi:portal-navigate", syncPath);
    };
  }, [slug]);

  const openChat = (id) => {
    window.history.pushState({ serviceChatFromList: true }, "", `/admin/${slug}/${id}`);
    setChatId(id);
  };

  const backToList = () => {
    if (window.history.state?.serviceChatFromList) {
      window.history.back();
    } else {
      window.history.replaceState({}, "", `/admin/${slug}`);
      setChatId(null);
    }
  };

  return chatId
    ? <ServiceChatDetailPage key={chatId} chatId={chatId} token={token} isSuper={isSuper} service={service} onBack={backToList} />
    : <ServiceChatListPage token={token} service={service} title={title} onOpen={openChat} listState={listState} onListStateChange={setListState} />;
}
