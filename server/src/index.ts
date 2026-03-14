import express, { Request, Response, NextFunction } from "express";
import mongoose, { Schema, Document, Types } from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import fs from "fs";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/recipeapp";

app.use(cors({ origin: "*", credentials: true }));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB connection error:", err));

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthRequest extends Request {
  userId?: string;
}

interface JwtPayload {
  userId: string;
}

// ─── Models ───────────────────────────────────────────────────────────────────

interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  avatar?: string;
  createdAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    avatar: { type: String },
  },
  { timestamps: true }
);

const User = mongoose.model<IUser>("User", userSchema);

interface IComment {
  _id?: Types.ObjectId;
  user: Types.ObjectId;
  text: string;
  createdAt: Date;
}

interface IRecipe extends Document {
  title: string;
  content: string;
  image?: string;
  author: Types.ObjectId;
  likes: Types.ObjectId[];
  comments: IComment[];
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

const recipeSchema = new Schema<IRecipe>(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    image: { type: String },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    comments: [commentSchema],
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

const Recipe = mongoose.model<IRecipe>("Recipe", recipeSchema);

// ─── Multer ────────────────────────────────────────────────────────────────────

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"));
  }
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// ─── Middleware ────────────────────────────────────────────────────────────────

const authenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ message: "No token provided" });
    return;
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

const optionalAuth = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
      req.userId = decoded.userId;
    } catch {
      // proceed without auth
    }
  }
  next();
};

// ─── Auth Routes ──────────────────────────────────────────────────────────────

app.post("/api/auth/register", async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      res.status(409).json({ message: "Username or email already taken" });
      return;
    }
    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ username, email, password: hashed });
    const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({
      token,
      user: { _id: user._id, username: user.username, email: user.email, avatar: user.avatar },
    });
  } catch (err) {
    console.log("Register error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/auth/login", async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }
    const user = await User.findOne({ email });
    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }
    const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: "7d" });
    res.json({
      token,
      user: { _id: user._id, username: user.username, email: user.email, avatar: user.avatar },
    });
  } catch (err) {
    console.log("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/auth/me", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.userId).select("-password");
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }
    res.json(user);
  } catch (err) {
    console.log("Me error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ─── Image Upload Route ────────────────────────────────────────────────────────

app.post(
  "/api/upload",
  authenticate,
  upload.single("image"),
  (req: Request, res: Response): void => {
    if (!req.file) {
      res.status(400).json({ message: "No file uploaded" });
      return;
    }
    const imageUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
    res.json({ url: imageUrl, filename: req.file.filename });
  }
);

// ─── Recipe Routes ────────────────────────────────────────────────────────────

app.get("/api/recipes", optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = (req.query.search as string) || "";
    const tag = (req.query.tag as string) || "";

    const query: Record<string, unknown> = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } },
      ];
    }
    if (tag) {
      query.tags = tag;
    }

    const total = await Recipe.countDocuments(query);
    const recipes = await Recipe.find(query)
      .populate("author", "username avatar")
      .select("-comments")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ recipes, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.log("Get recipes error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/recipes/:id", optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const recipe = await Recipe.findById(req.params.id)
      .populate("author", "username avatar")
      .populate("comments.user", "username avatar");
    if (!recipe) {
      res.status(404).json({ message: "Recipe not found" });
      return;
    }
    res.json(recipe);
  } catch (err) {
    console.log("Get recipe error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/recipes", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, content, image, tags } = req.body;
    if (!title || !content) {
      res.status(400).json({ message: "Title and content are required" });
      return;
    }
    const recipe = await Recipe.create({
      title,
      content,
      image,
      tags: tags || [],
      author: req.userId,
    });
    const populated = await recipe.populate("author", "username avatar");
    res.status(201).json(populated);
  } catch (err) {
    console.log("Create recipe error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/recipes/:id", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      res.status(404).json({ message: "Recipe not found" });
      return;
    }
    if (recipe.author.toString() !== req.userId) {
      res.status(403).json({ message: "Not authorized" });
      return;
    }
    const { title, content, image, tags } = req.body;
    recipe.title = title ?? recipe.title;
    recipe.content = content ?? recipe.content;
    recipe.image = image ?? recipe.image;
    recipe.tags = tags ?? recipe.tags;
    await recipe.save();
    const populated = await recipe.populate("author", "username avatar");
    res.json(populated);
  } catch (err) {
    console.log("Update recipe error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.delete("/api/recipes/:id", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      res.status(404).json({ message: "Recipe not found" });
      return;
    }
    if (recipe.author.toString() !== req.userId) {
      res.status(403).json({ message: "Not authorized" });
      return;
    }
    if (recipe.image) {
      const filename = recipe.image.split("/uploads/")[1];
      if (filename) {
        const filePath = path.join(uploadsDir, filename);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
    }
    await recipe.deleteOne();
    res.json({ message: "Recipe deleted" });
  } catch (err) {
    console.log("Delete recipe error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/recipes/:id/like", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      res.status(404).json({ message: "Recipe not found" });
      return;
    }
    const userId = new Types.ObjectId(req.userId);
    const alreadyLiked = recipe.likes.some((id) => id.equals(userId));
    if (alreadyLiked) {
      recipe.likes = recipe.likes.filter((id) => !id.equals(userId));
    } else {
      recipe.likes.push(userId);
    }
    await recipe.save();
    res.json({ likes: recipe.likes.length, liked: !alreadyLiked });
  } catch (err) {
    console.log("Like error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/recipes/:id/comments", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      res.status(400).json({ message: "Comment text is required" });
      return;
    }
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      res.status(404).json({ message: "Recipe not found" });
      return;
    }
    recipe.comments.push({
      user: new Types.ObjectId(req.userId),
      text: text.trim(),
      createdAt: new Date(),
    });
    await recipe.save();
    const populated = await recipe.populate("comments.user", "username avatar");
    const newComment = populated.comments[populated.comments.length - 1];
    res.status(201).json(newComment);
  } catch (err) {
    console.log("Comment error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.delete(
  "/api/recipes/:id/comments/:commentId",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const recipe = await Recipe.findById(req.params.id);
      if (!recipe) {
        res.status(404).json({ message: "Recipe not found" });
        return;
      }
      const comment = recipe.comments.find(
        (c) => c._id?.toString() === req.params.commentId
      );
      if (!comment) {
        res.status(404).json({ message: "Comment not found" });
        return;
      }
      if (comment.user.toString() !== req.userId && recipe.author.toString() !== req.userId) {
        res.status(403).json({ message: "Not authorized" });
        return;
      }
      recipe.comments = recipe.comments.filter(
        (c) => c._id?.toString() !== req.params.commentId
      );
      await recipe.save();
      res.json({ message: "Comment deleted" });
    } catch (err) {
      console.log("Delete comment error:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

app.get("/api/users/:userId/recipes", async (req: Request, res: Response): Promise<void> => {
  try {
    const recipes = await Recipe.find({ author: req.params.userId })
      .populate("author", "username avatar")
      .select("-comments")
      .sort({ createdAt: -1 });
    res.json(recipes);
  } catch (err) {
    console.log("User recipes error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
