export interface User {
  _id: string;
  username: string;
  email: string;
  avatar?: string;
  createdAt?: string;
}

export interface Comment {
  _id: string;
  user: User;
  text: string;
  createdAt: string;
}

export interface Recipe {
  _id: string;
  title: string;
  content: string;
  image?: string;
  author: User;
  likes: string[];
  comments: Comment[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RecipesResponse {
  recipes: Recipe[];
  total: number;
  page: number;
  pages: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}
