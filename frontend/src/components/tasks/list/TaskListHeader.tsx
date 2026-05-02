const TaskListHeader = () => {
  return (
    <div className="flex items-center bg-gray-100 border-b border-gray-200 px-4 py-2 text-xs font-semibold text-gray-500 uppercase sticky top-0 z-10">
      <div className="flex-1 min-w-[300px]">Task Name</div>
      <div className="w-32 hidden md:block">Status</div>
      <div className="w-32 hidden md:block">Priority</div>
      <div className="w-40 hidden lg:block">Assignees</div>
      <div className="w-32 hidden lg:block">Due Date</div>
      <div className="w-20 text-right">Actions</div>
    </div>
  );
};

export default TaskListHeader;