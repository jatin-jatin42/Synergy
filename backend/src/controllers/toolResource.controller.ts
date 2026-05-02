import { Request, Response } from 'express';
import ToolResource from '../models/ToolResource.model';

interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  };
}

// @desc    Get all tools
// @route   GET /api/resources/tools-tech
// @access  Public (Authenticated)
export const getAllTools = async (req: AuthRequest, res: Response) => {
  try {
    const { category, pricing, search } = req.query;
    let query: any = { isActive: true };

    if (category) query.category = category;
    if (pricing) query.pricing = pricing;
    if (search) {
      query.$or = [
        { toolName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search as string, 'i')] } }
      ];
    }

    const tools = await ToolResource.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(tools);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Create tool
// @route   POST /api/resources/tools-tech
// @access  Admin, Manager
export const createTool = async (req: AuthRequest, res: Response) => {
  try {
    const { toolName, description, category, officialUrl, documentationUrl, tags, pricing, features } = req.body;

    if (!toolName || !category || !officialUrl) {
      return res.status(400).json({ msg: 'Tool Name, Category and Official URL are required' });
    }

    const tool = new ToolResource({
      toolName,
      description,
      category,
      officialUrl,
      documentationUrl,
      tags,
      pricing,
      features,
      createdBy: req.user!.id
    });

    await tool.save();
    res.status(201).json(tool);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Delete tool
// @route   DELETE /api/resources/tools-tech/:id
// @access  Admin, Manager
export const deleteTool = async (req: AuthRequest, res: Response) => {
  try {
    const tool = await ToolResource.findById(req.params.id);
    if (!tool) return res.status(404).json({ msg: 'Tool not found' });

    await tool.deleteOne();
    res.json({ msg: 'Tool removed' });
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// ... existing imports and code ...

// @desc    Get single tool by ID
// @route   GET /api/resources/tools-tech/:id
// @access  Public (Authenticated)
export const getToolById = async (req: AuthRequest, res: Response) => {
  try {
    const tool = await ToolResource.findById(req.params.id)
      .populate('createdBy', 'name email role');
    
    if (!tool) return res.status(404).json({ msg: 'Tool not found' });

    res.json(tool);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Update tool
// @route   PUT /api/resources/tools-tech/:id
// @access  Admin, Manager
export const updateTool = async (req: AuthRequest, res: Response) => {
  try {
    const tool = await ToolResource.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!tool) return res.status(404).json({ msg: 'Tool not found' });
    res.json(tool);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};
