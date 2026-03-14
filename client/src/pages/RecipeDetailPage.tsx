import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "@/lib/api";
import { Recipe, Comment } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, MessageCircle, Edit2, Trash2, Send, Loader2, ArrowLeft, X } from "lucide-react";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { toast } from "sonner";

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [likePending, setLikePending] = useState(false);
  const [comment, setComment] = useState("");
  const [commentPending, setCommentPending] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);

  useEffect(() => {
    const fetchRecipe = async () => {
      try {
        const res = await api.get<Recipe>(`/recipes/${id}`);
        setRecipe(res.data);
        setLikeCount(res.data.likes.length);
        if (user) setLiked(res.data.likes.includes(user._id));
      } catch {
        toast.error("Recipe not found");
        navigate("/");
      } finally {
        setLoading(false);
      }
    };
    fetchRecipe();
  }, [id, user, navigate]);

  const handleLike = async () => {
    if (!isAuthenticated) {
      toast.error("Please login to like recipes");
      return;
    }
    setLikePending(true);
    try {
      const res = await api.post<{ likes: number; liked: boolean }>(`/recipes/${id}/like`);
      setLikeCount(res.data.likes);
      setLiked(res.data.liked);
    } catch {
      toast.error("Failed to update like");
    } finally {
      setLikePending(false);
    }
  };

  const handleComment = async () => {
    if (!comment.trim()) return;
    setCommentPending(true);
    try {
      const res = await api.post<Comment>(`/recipes/${id}/comments`, { text: comment });
      setRecipe((prev) => prev ? { ...prev, comments: [...prev.comments, res.data] } : prev);
      setComment("");
      toast.success("Comment added");
    } catch {
      toast.error("Failed to add comment");
    } finally {
      setCommentPending(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setDeletingCommentId(commentId);
    try {
      await api.delete(`/recipes/${id}/comments/${commentId}`);
      setRecipe((prev) =>
        prev ? { ...prev, comments: prev.comments.filter((c) => c._id !== commentId) } : prev
      );
      toast.success("Comment deleted");
    } catch {
      toast.error("Failed to delete comment");
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleDeleteRecipe = async () => {
    try {
      await api.delete(`/recipes/${id}`);
      toast.success("Recipe deleted");
      navigate("/");
    } catch {
      toast.error("Failed to delete recipe");
    }
  };

  if (loading) {
    return (
      <div className="container max-w-3xl py-8 space-y-4">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!recipe) return null;

  const isAuthor = user?._id === recipe.author._id;

  return (
    <div className="container max-w-3xl py-8">
      <Button variant="ghost" size="sm" className="mb-6 gap-2" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      {recipe.image && (
        <div className="rounded-xl overflow-hidden mb-6 max-h-80">
          <img src={recipe.image} alt={recipe.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-3">
        {recipe.tags.map((tag) => (
          <Badge key={tag} variant="secondary">
            {tag}
          </Badge>
        ))}
      </div>

      <h1 className="font-display text-3xl sm:text-4xl font-bold mb-4 leading-tight">
        {recipe.title}
      </h1>

      <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link to={`/profile/${recipe.author._id}`} className="flex items-center gap-2 group">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {recipe.author.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold group-hover:text-primary transition-colors">
                {recipe.author.username}
              </p>
              <p className="text-xs text-muted-foreground">{formatDate(recipe.createdAt)}</p>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={liked ? "default" : "outline"}
            size="sm"
            className="gap-2"
            onClick={handleLike}
            disabled={likePending}
          >
            <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
            {likeCount}
          </Button>

          {isAuthor && (
            <>
              <Button asChild variant="outline" size="sm" className="gap-2">
                <Link to={`/recipes/${id}/edit`}>
                  <Edit2 className="h-4 w-4" />
                  Edit
                </Link>
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" className="gap-2">
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Recipe</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteRecipe} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </div>
      </div>

      <Separator className="mb-6" />

      <div
        className="recipe-content prose-sm max-w-none mb-8 text-foreground leading-relaxed"
        dangerouslySetInnerHTML={{ __html: recipe.content }}
      />

      <Separator className="mb-6" />

      <div>
        <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-primary" />
          Comments ({recipe.comments.length})
        </h2>

        {isAuthenticated ? (
          <div className="flex gap-3 mb-6">
            <Avatar className="h-8 w-8 mt-1 shrink-0">
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                {user?.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-2">
              <Textarea
                placeholder="Share your thoughts..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="resize-none min-h-[80px]"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleComment();
                }}
              />
              <Button
                onClick={handleComment}
                disabled={!comment.trim() || commentPending}
                size="sm"
                className="gap-2"
              >
                {commentPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Post Comment
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 border rounded-lg mb-6 bg-muted/30">
            <p className="text-sm text-muted-foreground mb-2">Login to leave a comment</p>
            <Button asChild size="sm">
              <Link to="/login">Sign In</Link>
            </Button>
          </div>
        )}

        <div className="space-y-4">
          {recipe.comments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No comments yet. Be the first!
            </p>
          ) : (
            recipe.comments.map((c) => (
              <div key={c._id} className="flex gap-3 group">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                    {c.user.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Link
                      to={`/profile/${c.user._id}`}
                      className="text-sm font-semibold hover:text-primary transition-colors"
                    >
                      {c.user.username}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(c.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/90 break-words">{c.text}</p>
                </div>
                {(user?._id === c.user._id || isAuthor) && (
                  <button
                    onClick={() => handleDeleteComment(c._id)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1"
                    disabled={deletingCommentId === c._id}
                  >
                    {deletingCommentId === c._id ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : (
                      <X className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
                    )}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
