import { useEffect, useState } from "react";
import { Card, Sheet, Text, s } from "@/components/agro/ui";
import { apiRequest } from "@/services/api";

type Discussion = {
  post: { author_name: string; text: string };
  replies: { id: string; text: string }[];
};

export function CommunityDiscussion({ postId, onClose }: {
  postId: string;
  onClose: () => void;
}) {
  const [discussion, setDiscussion] = useState<Discussion>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const path = `/posts/${encodeURIComponent(postId)}/`;
    Promise.all([apiRequest(path), apiRequest(`${path}comments/`)]).then(([post, comments]) => {
      if (active) setDiscussion({ post, replies: comments.results });
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [postId]);

  return (
    <Sheet visible title="Community discussion" onClose={onClose}>
      {!discussion && (
        <Text style={s.small} accessibilityLiveRegion="polite">
          {failed ? "Could not open this discussion. The post may no longer be available." : "Loading discussion…"}
        </Text>
      )}
      {discussion && (
        <>
          <Card>
            <Text style={s.sectionTitle}>{discussion.post.author_name}</Text>
            <Text style={s.text}>{discussion.post.text}</Text>
          </Card>
          <Text style={s.sectionTitle}>Replies</Text>
          {!discussion.replies.length && <Text style={s.small}>No replies yet.</Text>}
          {discussion.replies.map(reply => (
            <Card key={reply.id}><Text style={s.text}>{reply.text}</Text></Card>
          ))}
        </>
      )}
    </Sheet>
  );
}
