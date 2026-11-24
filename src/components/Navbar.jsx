function Navbar({ bookingCount }) {
    return (
        <nav className="navbar">
            <h2 className="logo">IPL TICKET BOOKING</h2>

            <div className="nav-links">
                <a href="#">Home</a>
                <a href="#matches">Matches</a>
                <a href="#matches">Book Tickets</a>
                <a href="#matches">My Bookings</a>
            </div>

            <div className="booking-count">
                Bookings: {bookingCount}
            </div>
        </nav>
    );
}

export default Navbar;