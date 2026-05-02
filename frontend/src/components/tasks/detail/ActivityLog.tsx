const ActivityLog = () => {
  const activities = [
    { id: 1, user: 'System', text: 'Task created', time: '2 hours ago' },
    { id: 2, user: 'Manager', text: 'Changed priority to HIGH', time: '1 hour ago' },
    { id: 3, user: 'You', text: 'uploaded "design_mockup.png"', time: 'Just now' },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 space-y-4 p-4 overflow-y-auto">
        {activities.map((act) => (
          <div key={act.id} className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
              {act.user.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm text-gray-900">{act.user}</span>
                <span className="text-xs text-gray-500">{act.time}</span>
              </div>
              <p className="text-sm text-gray-600">{act.text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="p-4 border-t border-gray-100 bg-gray-50">
        <input 
          type="text" 
          placeholder="Write a comment..." 
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg   outline-none"
        />
      </div>
    </div>
  );
};

export default ActivityLog;