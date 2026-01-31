import Sidebar from './Sidebar';

export default function Layout({ children }) {
    return (
        <div className="flex min-h-screen bg-slate-900">
            <Sidebar />
            <main className="flex-1 ml-64 p-6 md:p-10 bg-slate-900 min-h-screen">
                {children}
            </main>
        </div>
    );
}
