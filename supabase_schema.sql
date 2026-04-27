-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create design_params table
CREATE TABLE IF NOT EXISTS design_params (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  project_type TEXT NOT NULL,
  styles TEXT[] NOT NULL,
  materials TEXT[] NOT NULL,
  lighting TEXT NOT NULL,
  needs TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create ai_generations table
CREATE TABLE IF NOT EXISTS ai_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  design_params_id UUID REFERENCES design_params(id),
  midjourney TEXT NOT NULL,
  stable_diffusion TEXT NOT NULL,
  complexity TEXT NOT NULL,
  confidence TEXT NOT NULL,
  image_url TEXT NOT NULL,
  secondary_image_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_design_params_project_id ON design_params(project_id);
CREATE INDEX IF NOT EXISTS idx_ai_generations_design_params_id ON ai_generations(design_params_id);
