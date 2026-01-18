import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-gray-800 mb-4">
          Welcome to EcoPole
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Real-time audience interaction platform
        </p>
        <Link
          href="/chat"
          className="inline-block px-8 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition duration-200 shadow-lg hover:shadow-xl"
        >
          Go to Live Chat
        </Link>
      </div>
    </div>
  );
}
