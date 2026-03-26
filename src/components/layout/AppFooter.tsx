import React from "react";

const AppFooter: React.FC = () => {
    return (
        <footer className="sticky bottom-0 w-full bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 z-[99]">
            <div className="px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-400 dark:text-gray-500">
                        &copy; {new Date().getFullYear()} WaveBox Admin
                    </span>
                    <span className="hidden sm:block text-gray-200 dark:text-gray-700">|</span>
                    <p className="text-xs font-semibold text-brand-500 uppercase tracking-widest opacity-80">
                        Premium Dashboard
                    </p>
                </div>

                <div className="flex items-center gap-6">
                    <a href="#" className="text-[11px] font-bold text-gray-400 dark:text-gray-500 hover:text-brand-500 dark:hover:text-white transition-colors uppercase tracking-widest">
                        Support
                    </a>
                    <a href="#" className="text-[11px] font-bold text-gray-400 dark:text-gray-500 hover:text-brand-500 dark:hover:text-white transition-colors uppercase tracking-widest">
                        Documentation
                    </a>
                    <a href="#" className="text-[11px] font-bold text-gray-400 dark:text-gray-500 hover:text-brand-500 dark:hover:text-white transition-colors uppercase tracking-widest">
                        API Docs
                    </a>
                </div>
            </div>
        </footer>
    );
};

export default AppFooter;
