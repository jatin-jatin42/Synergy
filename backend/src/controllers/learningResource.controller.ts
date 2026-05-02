import { Request, Response } from 'express';
import LearningResource from '../models/LearningResource.model';

interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  };
}

// @desc    Get all learning resources
// @route   GET /api/resources/learning
// @access  Public (Authenticated)
export const getAllResources = async (req: AuthRequest, res: Response) => {
  try {
    const { category, difficulty, search } = req.query;
    let query: any = { isActive: true };

    if (category) query.category = category;
    if (difficulty) query.difficulty = difficulty;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search as string, 'i')] } }
      ];
    }

    const resources = await LearningResource.find(query)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 });

    res.json(resources);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Create learning resource
// @route   POST /api/resources/learning
// @access  Admin, Manager
export const createResource = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, category, url, tags, difficulty } = req.body;

    if (!title || !category || !url) {
      return res.status(400).json({ msg: 'Title, Category, and URL are required' });
    }

    const resource = new LearningResource({
      title,
      description,
      category,
      url,
      tags,
      difficulty,
      createdBy: req.user!.id
    });

    await resource.save();
    res.status(201).json(resource);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Like a resource
// @route   POST /api/resources/learning/:id/like
// @access  All Authenticated
export const likeResource = async (req: AuthRequest, res: Response) => {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) return res.status(404).json({ msg: 'Resource not found' });

    const userId = req.user!.id as any; // Cast for mongoose comparison if needed

    // Toggle Like
    if (resource.likedBy.includes(userId)) {
      resource.likedBy = resource.likedBy.filter(id => id.toString() !== userId);
      resource.likes = Math.max(0, resource.likes - 1);
    } else {
      resource.likedBy.push(userId);
      resource.likes += 1;
    }

    await resource.save();
    res.json({ likes: resource.likes, likedBy: resource.likedBy });
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Delete resource
// @route   DELETE /api/resources/learning/:id
// @access  Admin, Manager
export const deleteResource = async (req: AuthRequest, res: Response) => {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) return res.status(404).json({ msg: 'Resource not found' });

    await resource.deleteOne();
    res.json({ msg: 'Resource removed' });
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};


// @desc    Get single resource by ID
// @route   GET /api/resources/learning/:id
// @access  Public (Authenticated)
export const getResourceById = async (req: AuthRequest, res: Response) => {
  try {
    const resource = await LearningResource.findById(req.params.id)
      .populate('createdBy', 'name email role');
    
    if (!resource) return res.status(404).json({ msg: 'Resource not found' });

    // Optional: Add computed fields for isLiked/hasViewed if needed by frontend
    const resourceObj = resource.toObject();
    const userId = req.user!.id;
    
    // @ts-ignore
    resourceObj.isLiked = resource.likedBy.some(id => id.toString() === userId);
    // @ts-ignore
    resourceObj.hasViewed = resource.viewedBy.some(v => v.user.toString() === userId);

    res.json(resourceObj);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Update resource
// @route   PUT /api/resources/learning/:id
// @access  Admin, Manager
export const updateResource = async (req: AuthRequest, res: Response) => {
  try {
    const resource = await LearningResource.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!resource) return res.status(404).json({ msg: 'Resource not found' });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};

// @desc    Track view (Increment view count)
// @route   PATCH /api/resources/learning/:id/view
// @access  Public (Authenticated)
export const trackView = async (req: AuthRequest, res: Response) => {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) return res.status(404).json({ msg: 'Resource not found' });

    const userId = req.user!.id;
    // Check if user already viewed
    const alreadyViewed = resource.viewedBy.some((v: any) => v.user.toString() === userId);

    if (!alreadyViewed) {
      resource.views += 1;
      resource.viewedBy.push({ user: userId, viewedAt: new Date() } as any);
      await resource.save();
    }

    res.json({ views: resource.views, viewed: !alreadyViewed });
  } catch (err) {
    res.status(500).json({ msg: 'Server Error', error: (err as Error).message });
  }
};
