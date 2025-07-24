import { Link, Outlet } from "react-router-dom";

const Layout = () => {
    return (
        <div className="">
            {/* <nav className="mb-4 space-x-4">
                <Link to="/" className="text-blue-500">Home</Link>
                <Link to="/about" className="text-blue-500">About</Link>
            </nav> */}

            {/* <hr className="mb-4" /> */}
            <Outlet />
        </div>
    );
};

export default Layout;
