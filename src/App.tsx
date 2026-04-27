/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopAppBar } from './components/TopAppBar';
import { ParameterPanel } from './components/ParameterPanel';
import { Workspace } from './components/Workspace';
import { motion, AnimatePresence } from 'motion/react';
import { X, Save, FolderOpen } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { supabase } from './supabase';

export interface DesignParams {
  projectType: string;
  styles: string[];
  materials: string[];
  lighting: string;
  needs: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export default function App() {
  const [isEngineOptimized, setIsEngineOptimized] = useState(true);
  const [params, setParams] = useState<DesignParams>({
    projectType: '博物馆',
    styles: ['极简科技风'],
    materials: ['夯土/原木'],
    lighting: '自然光漫反射',
    needs: '',
  });

  const [aiOutput, setAiOutput] = useState({
    midjourney: 'waiting for generation...',
    stableDiffusion: 'waiting for generation...',
    complexity: 'Level 4',
    confidence: '98.4%',
    imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1200&auto=format&fit=crop',
    secondaryImageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=800&auto=format&fit=crop',
    isGenerating: false,
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');

  const getStyleImages = (styles: string[]) => {
    const styleMap: Record<string, string[]> = {
      '极简科技风': [
        'https://images.unsplash.com/photo-1497366216548-37526070297c',
        'https://images.unsplash.com/photo-1516339901600-2e1a62986307',
        'https://images.unsplash.com/photo-1497366811353-6870744d04b2'
      ],
      '历史厚重感': [
        'https://images.unsplash.com/photo-1518998053574-53ee753fe1d4',
        'https://images.unsplash.com/photo-1554995207-c18c203602cb',
        'https://images.unsplash.com/photo-1545893835-abaa50cdaee1'
      ],
      '自然生态风': [
        'https://images.unsplash.com/photo-1510798831971-661eb04b3739',
        'https://images.unsplash.com/photo-1444858291040-5897cd397308',
        'https://images.unsplash.com/photo-1505330622279-bf7d7fc918f4'
      ]
    };

    let selectedUrls: string[] = [];
    styles.forEach(style => {
      if (styleMap[style]) {
        selectedUrls = [...selectedUrls, ...styleMap[style]];
      }
    });

    if (selectedUrls.length === 0) {
      selectedUrls = ['https://images.unsplash.com/photo-1497366216548-37526070297c'];
    }

    return selectedUrls;
  };

  // Fetch projects from Supabase
  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching projects:', error);
        return;
      }

      setProjects(data || []);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  // Create a new project
  const createProject = async () => {
    if (!newProjectName) return;

    try {
      const { data, error } = await supabase
        .from('projects')
        .insert({
          name: newProjectName,
          description: newProjectDescription,
          user_id: 'default-user' // Replace with actual user ID in production
        })
        .select();

      if (error) {
        console.error('Error creating project:', error);
        return;
      }

      if (data && data.length > 0) {
        setCurrentProject(data[0]);
        setProjects(prev => [data[0], ...prev]);
        setShowProjectModal(false);
        setNewProjectName('');
        setNewProjectDescription('');
      }
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  // Save design parameters and AI output
  const saveProject = async () => {
    if (!currentProject) {
      setShowProjectModal(true);
      return;
    }

    try {
      // Save design parameters
      const { data: designParams, error: designParamsError } = await supabase
        .from('design_params')
        .insert({
          project_id: currentProject.id,
          project_type: params.projectType,
          styles: params.styles,
          materials: params.materials,
          lighting: params.lighting,
          needs: params.needs
        })
        .select();

      if (designParamsError) {
        console.error('Error saving design parameters:', designParamsError);
        return;
      }

      if (designParams && designParams.length > 0) {
        // Save AI generation
        await supabase
          .from('ai_generations')
          .insert({
            design_params_id: designParams[0].id,
            midjourney: aiOutput.midjourney,
            stable_diffusion: aiOutput.stableDiffusion,
            complexity: aiOutput.complexity,
            confidence: aiOutput.confidence,
            image_url: aiOutput.imageUrl,
            secondary_image_url: aiOutput.secondaryImageUrl
          });

        alert('Project saved successfully!');
      }
    } catch (error) {
      console.error('Error saving project:', error);
      alert('Error saving project. Please try again.');
    }
  };

  // Load project
  const loadProject = async (projectId: string) => {
    try {
      // Get project details
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      if (projectError) {
        console.error('Error loading project:', projectError);
        return;
      }

      // Get latest design parameters for the project
      const { data: designParams, error: designParamsError } = await supabase
        .from('design_params')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (designParamsError) {
        console.error('Error loading design parameters:', designParamsError);
        return;
      }

      // Get latest AI generation for the design parameters
      const { data: aiGeneration, error: aiGenerationError } = await supabase
        .from('ai_generations')
        .select('*')
        .eq('design_params_id', designParams.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (aiGenerationError) {
        console.error('Error loading AI generation:', aiGenerationError);
        return;
      }

      // Update state
      setCurrentProject(project);
      setParams({
        projectType: designParams.project_type,
        styles: designParams.styles,
        materials: designParams.materials,
        lighting: designParams.lighting,
        needs: designParams.needs
      });
      setAiOutput({
        midjourney: aiGeneration.midjourney,
        stableDiffusion: aiGeneration.stable_diffusion,
        complexity: aiGeneration.complexity,
        confidence: aiGeneration.confidence,
        imageUrl: aiGeneration.image_url,
        secondaryImageUrl: aiGeneration.secondary_image_url,
        isGenerating: false
      });
    } catch (error) {
      console.error('Error loading project:', error);
    }
  };

  // Fetch projects on component mount
  useEffect(() => {
    fetchProjects();
  }, []);

  const handleGenerate = async () => {
    setAiOutput(prev => ({ ...prev, isGenerating: true }));
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `You are an architectural AI engine. Based on these parameters, generate two high-quality AI image prompts (one for Midjourney, one for Stable Diffusion) for a futuristic space design.
      
      Parameters:
      - Project Type: ${params.projectType}
      - Styles: ${params.styles.join(', ')}
      - Materials: ${params.materials.join(', ')}
      - Lighting: ${params.lighting}
      - Special Needs: ${params.needs}
      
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
        const styleUrls = getStyleImages(params.styles);
        const mainImg = styleUrls[Math.floor(Math.random() * styleUrls.length)] + '?q=80&w=1200&auto=format&fit=crop';
        const secondImg = styleUrls[Math.floor(Math.random() * styleUrls.length)] + '?q=80&w=800&auto=format&fit=crop';
        
        setAiOutput({
          ...result,
          imageUrl: mainImg,
          secondaryImageUrl: secondImg,
          isGenerating: false,
        });
      }
    } catch (error) {
      console.error("Generation failed:", error);
      setAiOutput(prev => ({ ...prev, isGenerating: false }));
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface-container-lowest font-sans text-on-surface">
      <Sidebar />
      
      <div className="flex flex-1 flex-col min-w-0 ml-64">
        <TopAppBar />
        
        <main className="mt-16 flex flex-1 overflow-hidden p-6 gap-6">
          <ParameterPanel 
            params={params} 
            setParams={setParams} 
            onGenerate={handleGenerate} 
            isGenerating={aiOutput.isGenerating}
          />
          <Workspace aiOutput={aiOutput} />
        </main>
      </div>

      {/* Project Management Buttons */}
      <div className="fixed bottom-6 left-64 flex gap-4 z-[100]">
        <button
          onClick={() => setShowProjectModal(true)}
          className="flex items-center gap-2 rounded-sm bg-brand-obsidian px-4 py-2 shadow-[0_0_20px_rgba(0,240,255,0.1)] hover:bg-brand-obsidian/80 transition-colors"
        >
          <FolderOpen size={16} />
          <span>Load Project</span>
        </button>
        <button
          onClick={saveProject}
          className="flex items-center gap-2 rounded-sm bg-brand-cyan px-4 py-2 shadow-[0_0_20px_rgba(0,240,255,0.3)] hover:bg-brand-cyan/80 transition-colors"
        >
          <Save size={16} />
          <span>Save Project</span>
        </button>
      </div>

      {/* Project Modal */}
      <AnimatePresence>
        {showProjectModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200]"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-surface-container w-full max-w-md rounded-sm p-6 shadow-xl"
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">{currentProject ? 'Load Project' : 'Create Project'}</h2>
                <button
                  onClick={() => setShowProjectModal(false)}
                  className="text-on-surface-variant hover:text-white"
                >
                  <X size={24} />
                </button>
              </div>
              
              {!currentProject && (
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium mb-1">Project Name</label>
                    <input
                      type="text"
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      className="w-full bg-surface border border-outline rounded-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-cyan"
                      placeholder="Enter project name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      value={newProjectDescription}
                      onChange={(e) => setNewProjectDescription(e.target.value)}
                      className="w-full bg-surface border border-outline rounded-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-cyan"
                      placeholder="Enter project description"
                      rows={3}
                    />
                  </div>
                  <button
                    onClick={createProject}
                    className="w-full bg-brand-cyan py-2 rounded-sm hover:bg-brand-cyan/80 transition-colors"
                  >
                    Create Project
                  </button>
                </div>
              )}
              
              {currentProject && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Select a project</h3>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {projects.map((project) => (
                      <div
                        key={project.id}
                        onClick={() => {
                          loadProject(project.id);
                          setShowProjectModal(false);
                        }}
                        className="p-3 border border-outline rounded-sm hover:bg-surface-container-low cursor-pointer transition-colors"
                      >
                        <h4 className="font-medium">{project.name}</h4>
                        <p className="text-sm text-on-surface-variant">{project.description}</p>
                        <p className="text-xs text-on-surface-variant mt-1">
                          Created: {new Date(project.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optimized State Toast */}
      <AnimatePresence>
        {isEngineOptimized && (
          <motion.div 
            initial={{ opacity: 0, y: 20, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed bottom-6 right-6 flex items-center gap-3 rounded-sm border border-brand-cyan/30 bg-brand-obsidian px-4 py-3 shadow-[0_0_20px_rgba(0,240,255,0.1)] z-[100]"
          >
            <div className="h-2 w-2 animate-pulse rounded-full bg-brand-cyan" />
            <span className="font-space-grotesk text-xs font-bold uppercase tracking-widest text-brand-cyan">
              引擎已优化
            </span>
            <button 
              onClick={() => setIsEngineOptimized(false)}
              className="ml-4 text-on-surface-variant transition-colors hover:text-white"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
