import Swal from "sweetalert2";

export const showSwal = (options: any) => {
    const isDarkMode = document.documentElement.classList.contains("dark");

    return Swal.fire({
        ...options,
        customClass: {
            popup: "!rounded-2xl !bg-white dark:!bg-gray-dark !border !border-gray-200 dark:!border-gray-800 !shadow-theme-xl",
            title: "!text-xl !font-semibold !text-gray-800 dark:!text-white/90 !font-outfit",
            htmlContainer: "!text-sm !text-gray-500 dark:!text-gray-400 !font-outfit",
            confirmButton: "!bg-brand-500 !text-white !px-6 !py-2.5 !rounded-lg !text-sm !font-medium hover:!bg-brand-600 focus:!ring-4 focus:!ring-brand-500/20 !transition-all !duration-200 !mx-1",
            cancelButton: "!bg-white dark:!bg-white/5 !text-gray-700 dark:!text-gray-300 !border !border-gray-200 dark:!border-gray-800 !px-6 !py-2.5 !rounded-lg !text-sm !font-medium hover:!bg-gray-50 dark:hover:!bg-white/10 !transition-all !duration-200 !mx-1",
            actions: "!gap-0 !mt-6",
            icon: "!border-none",
        },
        buttonsStyling: false,
        background: isDarkMode ? "#1a2231" : "#ffffff", // Matches --color-gray-dark and --color-white
        color: isDarkMode ? "rgba(255, 255, 255, 0.9)" : "#1d2939",
        backdrop: `rgba(0, 0, 0, ${isDarkMode ? "0.6" : "0.4"})`,
        didOpen: (popup) => {
            popup.style.zIndex = "999999";
        }
    });
};

export const toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
        toast.style.zIndex = "999999";
        toast.addEventListener("mouseenter", Swal.stopTimer);
        toast.addEventListener("mouseleave", Swal.resumeTimer);
    },
    customClass: {
        popup: "!rounded-xl !bg-white dark:!bg-gray-dark !border !border-gray-200 dark:!border-gray-800 !shadow-theme-lg !p-4",
        title: "!text-sm !font-medium !text-gray-800 dark:!text-white/90 !font-outfit",
    },
});
