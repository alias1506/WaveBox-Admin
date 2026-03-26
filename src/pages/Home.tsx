import PageMeta from "../components/common/PageMeta";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Dashboard | WaveBox Admin"
        description="WaveBox Admin Dashboard"
      />
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">
            Welcome to WaveBox Admin
          </h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            Your dashboard is ready. Start building your admin panel here.
          </p>
        </div>
      </div>
    </>
  );
}
