import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import ClassicEditor from "@ckeditor/ckeditor5-build-classic";
import api from "@/lib/api";
import { Recipe } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ImageUpload from "@/components/ImageUpload";
import { Loader2, X, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const recipeSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(120, "Title too long"),
  content: z.string().min(10, "Content must be at least 10 characters"),
  image: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

type RecipeForm = z.infer<typeof recipeSchema>;

export default function RecipeFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(isEdit);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RecipeForm>({
    resolver: zodResolver(recipeSchema),
    defaultValues: { title: "", content: "", image: "", tags: [] },
  });

  const imageValue = watch("image");

  useEffect(() => {
    if (!isEdit || !id) return;
    const fetchRecipe = async () => {
      try {
        const res = await api.get<Recipe>(`/recipes/${id}`);
        setValue("title", res.data.title);
        setValue("content", res.data.content);
        setValue("image", res.data.image || "");
        setTags(res.data.tags);
      } catch {
        toast.error("Failed to load recipe");
        navigate("/");
      } finally {
        setFetchLoading(false);
      }
    };
    fetchRecipe();
  }, [id, isEdit, setValue, navigate]);

  const addTag = () => {
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed) && tags.length < 8) {
      setTags((prev) => [...prev, trimmed]);
      setTagInput("");
    }
  };

  const removeTag = (tag: string) => setTags((prev) => prev.filter((t) => t !== tag));

  const onSubmit = async (data: RecipeForm) => {
    setLoading(true);
    try {
      const payload = { ...data, tags };
      if (isEdit) {
        await api.put(`/recipes/${id}`, payload);
        toast.success("Recipe updated");
        navigate(`/recipes/${id}`);
      } else {
        const res = await api.post<Recipe>("/recipes", payload);
        toast.success("Recipe created");
        navigate(`/recipes/${res.data._id}`);
      }
    } catch {
      toast.error(isEdit ? "Failed to update recipe" : "Failed to create recipe");
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container max-w-3xl py-8">
      <Button variant="ghost" size="sm" className="mb-6 gap-2" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl">
            {isEdit ? "Edit Recipe" : "Create New Recipe"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-1.5">
              <Label htmlFor="title">Recipe Title</Label>
              <Input
                id="title"
                placeholder="e.g. Classic Margherita Pizza"
                {...register("title")}
              />
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Cover Image</Label>
              <ImageUpload
                value={imageValue}
                onChange={(url) => setValue("image", url)}
                onClear={() => setValue("image", "")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Tags</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. italian, vegetarian"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 bg-secondary text-secondary-foreground text-xs px-2.5 py-1 rounded-full"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="hover:text-destructive transition-colors"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Recipe Content</Label>
              <Controller
                name="content"
                control={control}
                render={({ field }) => (
                  <div className="border rounded-md overflow-hidden">
                    <CKEditor
                      editor={ClassicEditor}
                      data={field.value}
                      onChange={(_event, editor) => {
                        field.onChange(editor.getData());
                      }}
                      config={{
                        toolbar: [
                          "heading",
                          "|",
                          "bold",
                          "italic",
                          "link",
                          "bulletedList",
                          "numberedList",
                          "|",
                          "blockQuote",
                          "insertTable",
                          "|",
                          "undo",
                          "redo",
                        ],
                        placeholder:
                          "Write your recipe here...\n\nInclude ingredients, steps, tips, and anything else!",
                      }}
                    />
                  </div>
                )}
              />
              {errors.content && (
                <p className="text-xs text-destructive">{errors.content.message}</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading} className="gap-2">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? "Update Recipe" : "Publish Recipe"}
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
