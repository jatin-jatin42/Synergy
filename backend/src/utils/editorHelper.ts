// Recursively search the Tiptap JSON tree for mentions
export const extractMentions = (content: any): string[] => {
    const mentionedUserIds: string[] = [];

    const traverse = (node: any) => {
        if (node.type === 'mention' && node.attrs && node.attrs.id) {
            mentionedUserIds.push(node.attrs.id);
        }
        if (node.content && Array.isArray(node.content)) {
            node.content.forEach((child: any) => traverse(child));
        }
    };

    if (content && typeof content === 'object') {
        traverse(content);
    }
    
    // Return unique IDs
    return [...new Set(mentionedUserIds)];
};