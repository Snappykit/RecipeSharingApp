import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "@/lib/api";
import { Recipe, User } from "@/types";
import RecipeCard from "@/components/RecipeCard";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/context/AuthContext";
import { PlusCircle, ChefHat } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const { user: currentUser } = useAuth();

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  const isOwnProfile = currentUser?._id === userId;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [userRes, recipesRes] = await Promise.all([
          api.get<User>(`/auth/me`).catch(() => null),
          api.get<Recipe[]>(`/users/${userId}/recipes`),
        ]);

        if (isOwnProfile && userRes) {
          setProfileUser(userRes.data);
        } else if (recipesRes.data.length > 0) {
          setProfileUser(recipesRes.data[0].author);
        } else {
          setProfileUser({ _id: userId!, username: "User", email: "" });
        }

        setRecipes(recipesRes.data);
      } catch {
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId, isOwnProfile]);

  if (loading) {
    return (
      <div className="container max-w-4xl py-8">
        <div className="flex items-center gap-4 mb-8">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl py-8">
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 ring-2 ring-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold font-display">
              {profileUser?.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="font-display text-2xl font-bold">{profileUser?.username}</h1>
            {profileUser?.createdAt && (
              <p className="text-sm text-muted-foreground">
                Member since {formatDate(profileUser.createdAt)}
              </p>
            )}
            <p className="text-sm text-muted-foreground mt-0.5">
              {recipes.length} {recipes.length === 1 ? "recipe" : "recipes"}
            </p>
          </div>
        </div>

        {isOwnProfile && (
          <Button asChild className="gap-2">
            <Link to="/recipes/new">
              <PlusCircle className="h-4 w-4" />
              New Recipe
            </Link>
          </Button>
        )}
      </div>

      <Separator className="mb-8" />

      {recipes.length === 0 ? (
        <div className="text-center py-16">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-muted rounded-full">
              <ChefHat className="h-8 w-8 text-muted-foreground" />
            </div>
          </div>
          <p className="text-muted-foreground text-lg mb-2">
            {isOwnProfile ? "You haven't posted any recipes yet." : "No recipes posted yet."}
          </p>
          {isOwnProfile && (
            <Button asChild className="mt-4 gap-2">
              <Link to="/recipes/new">
                <PlusCircle className="h-4 w-4" />
                Share Your First Recipe
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe._id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
}
