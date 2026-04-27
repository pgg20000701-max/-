import express from 'express';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// API routes

// Get all projects
app.get('/api/projects', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*');

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new project
app.post('/api/projects', async (req, res) => {
  try {
    const { name, description, user_id } = req.body;

    const { data, error } = await supabase
      .from('projects')
      .insert({ name, description, user_id })
      .select();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get project by ID
app.get('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update project
app.put('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const { data, error } = await supabase
      .from('projects')
      .update({ name, description, updated_at: new Date() })
      .eq('id', id)
      .select();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(data[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete project
app.delete('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create design parameters
app.post('/api/design-params', async (req, res) => {
  try {
    const { project_id, project_type, styles, materials, lighting, needs } = req.body;

    const { data, error } = await supabase
      .from('design_params')
      .insert({ project_id, project_type, styles, materials, lighting, needs })
      .select();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get design params by project ID
app.get('/api/design-params/project/:project_id', async (req, res) => {
  try {
    const { project_id } = req.params;

    const { data, error } = await supabase
      .from('design_params')
      .select('*')
      .eq('project_id', project_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      return res.status(404).json({ error: 'Design parameters not found' });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create AI generation
app.post('/api/ai-generations', async (req, res) => {
  try {
    const { design_params_id, midjourney, stable_diffusion, complexity, confidence, image_url, secondary_image_url } = req.body;

    const { data, error } = await supabase
      .from('ai_generations')
      .insert({ design_params_id, midjourney, stable_diffusion, complexity, confidence, image_url, secondary_image_url })
      .select();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get AI generations by design params ID
app.get('/api/ai-generations/:design_params_id', async (req, res) => {
  try {
    const { design_params_id } = req.params;

    const { data, error } = await supabase
      .from('ai_generations')
      .select('*')
      .eq('design_params_id', design_params_id);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Generate AI prompts via Gemini
app.post('/api/generate', async (req, res) => {
  try {
    const { projectType, styles, materials, lighting, needs } = req.body;
    
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'Missing Gemini API key in backend' });
    }
    
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    const prompt = `You are an architectural AI engine. Based on these parameters, generate two high-quality AI image prompts (one for Midjourney, one for Stable Diffusion) for a futuristic space design.
      
      Parameters:
      - Project Type: ${projectType}
      - Styles: ${styles.join(', ')}
      - Materials: ${materials.join(', ')}
      - Lighting: ${lighting}
      - Special Needs: ${needs}
      
      Return a JSON object with:
      {
        "midjourney": "string",
        "stableDiffusion": "string",
        "complexity": "string (e.g. Level 4)",
        "confidence": "string (e.g. 98.4%)"
      }`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    if (response.text) {
      const result = JSON.parse(response.text);
      res.json(result);
    } else {
      res.status(500).json({ error: 'Failed to generate content' });
    }
  } catch (error) {
    console.error("Generation failed:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Export app for Vercel Serverless Function
export default app;

// Start server locally (Vercel sets VERCEL environment variable)
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}
