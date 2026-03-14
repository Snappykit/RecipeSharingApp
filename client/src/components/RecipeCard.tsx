import { Link } from "react-router-dom";
import { Recipe } from "@/types";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Heart, MessageCircle, Clock } from "lucide-react";
import { formatRelativeTime, stripHtml } from "@/lib/utils";

interface RecipeCardProps {
  recipe: Recipe;
}

export default function RecipeCard({ recipe }: RecipeCardProps) {
  const excerpt = stripHtml(recipe.content).slice(0, 120) + "...";

  return (
    <Link to={`/recipes/${recipe._id}`}>
      <Card className="h-full overflow-hidden hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 group">
        {recipe.image && (
          <div className="relative overflow-hidden h-48">
            <img
              src={recipe.image}
              alt={recipe.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        )}
        {!recipe.image && (
          <div className="h-48 bg-gradient-to-br from-primary/10 via-accent/10 to-secondary flex items-center justify-center">
            <span className="text-5xl">🍽️</span>
          </div>
        )}

        <CardContent className="p-4">
          <div className="flex flex-wrap gap-1.5 mb-2">
            {recipe.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs font-normal">
                {tag}
              </Badge>
            ))}
          </div>
          <h3 className="font-display font-semibold text-lg leading-tight mb-2 line-clamp-2 group-hover:text-primary transition-colors">
            {recipe.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2">{excerpt}</p>
        </CardContent>

        <CardFooter className="px-4 pb-4 pt-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarFallback className="text-xs bg-primary/10 text-primary">
                {recipe.author.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground font-medium">
              {recipe.author.username}
            </span>
          </div>
          <div className="flex items-center gap-3 text-muted-foreground">
            <span className="flex items-center gap-1 text-xs">
              <Heart className="h-3.5 w-3.5" />
              {recipe.likes.length}
            </span>
            <span className="flex items-center gap-1 text-xs">
              <MessageCircle className="h-3.5 w-3.5" />
              {recipe.comments?.length ?? 0}
            </span>
            <span className="flex items-center gap-1 text-xs">
              <Clock className="h-3.5 w-3.5" />
              {formatRelativeTime(recipe.createdAt)}
            </span>
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
