// import { useState } from 'react';

const TaskActivity = () => {


  return (
    <div className="flex flex-col h-full bg-white border-l border-gray-200">
      {/* Sidebar Header */}
      <div className="h-14 border-b border-gray-100 flex items-center px-4 justify-between bg-white">
         <h3 className="font-semibold text-gray-700">Activity</h3>
         <div className="flex gap-2">
            <button className="text-gray-400 hover:text-gray-600"><span className="material-symbols-outlined text-[18px]">notifications</span></button>
            <button className="text-gray-400 hover:text-gray-600"><span className="material-symbols-outlined text-[18px]">close</span></button>
         </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50/30">
         {/* Fake History Data for UI */}
         <div className="flex gap-3 text-sm">
            <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs font-bold shrink-0">JS</div>
            <div>
                <p className="text-gray-900"><span className="font-medium">Jatin Sharma</span> changed status to <span className="bg-blue-100 text-blue-700 px-1 rounded text-xs font-bold">IN PROGRESS</span></p>
                <p className="text-gray-400 text-xs mt-1">Today at 10:30 AM</p>
            </div>
         </div>

         <div className="flex gap-3 text-sm">
            <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-bold shrink-0">A</div>
            <div>
                <p className="text-gray-900"><span className="font-medium">Alex Chen</span> created this task</p>
                <p className="text-gray-400 text-xs mt-1">Yesterday at 4:00 PM</p>
            </div>
         </div>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-200">
        <div className="border border-gray-300 rounded-lg shadow-sm overflow-hidden transition">
            <textarea 
                placeholder="Write a comment..." 
                className="w-full border-none resize-none p-3 text-sm  min-h-[80px]"
            />
            <div className="bg-gray-50 p-2 flex justify-between items-center border-t border-gray-100">
                <div className="flex gap-2 text-gray-400">
                    <button className="hover:text-gray-600"><span className="material-symbols-outlined text-[18px]">attach_file</span></button>
                    <button className="hover:text-gray-600"><span className="material-symbols-outlined text-[18px]">sentiment_satisfied</span></button>
                </div>
                <button className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-blue-700 transition">Comment</button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default TaskActivity;