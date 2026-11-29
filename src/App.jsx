
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import './App.css';

function App() {
  const [matches, setMatches] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [customerName, setCustomerName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedMatch, setSelectedMatch] = useState(null);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  // FETCH MATCHES FROM SUPABASE
  const fetchMatches = async () => {
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      setError('Unable to fetch matches: ' + error.message);
      return;
    }

    setMatches(data || []);
    setError('');
  };

  // FETCH BOOKINGS FROM SUPABASE
  const fetchBookings = async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        matches (
          team1,
          team2
        )
      `)
      .order('booking_date', { ascending: false });

    if (error) {
      console.error('Booking fetch error:', error.message);
      return;
    }

    setBookings(data || []);
  };

  // FETCH DATA AND ENABLE REALTIME
  useEffect(() => {
    const loadData = async () => {
      setDataLoading(true);
      await Promise.all([
        fetchMatches(),
        fetchBookings()
      ]);
      setDataLoading(false);
    };

    loadData();

    const channel = supabase
      .channel('ipl-database-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches'
        },
        () => {
          fetchMatches();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings'
        },
        () => {
          fetchBookings();
        }
      )
      .subscribe((status) => {
        console.log('Realtime status:', status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // BOOK TICKETS
  const bookTicket = async () => {
    if (!customerName.trim()) {
      setError('Please enter your name.');
      return;
    }

    const ticketCount = Number(quantity);

    if (
      !Number.isInteger(ticketCount) ||
      ticketCount < 1 ||
      ticketCount > selectedMatch.available_seats
    ) {
      setError('Please enter a valid ticket quantity.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    // UPDATE AVAILABLE SEATS
    const { data: updatedMatch, error: updateError } =
      await supabase
        .from('matches')
        .update({
          available_seats:
            selectedMatch.available_seats - ticketCount
        })
        .eq('id', selectedMatch.id)
        .gte('available_seats', ticketCount)
        .select()
        .maybeSingle();

    if (updateError || !updatedMatch) {
      setError(
        updateError?.message ||
        'Seats are no longer available. Please refresh.'
      );

      await fetchMatches();
      setLoading(false);
      return;
    }

    // INSERT BOOKING DETAILS
    const { error: bookingError } = await supabase
      .from('bookings')
      .insert([
        {
          match_id: selectedMatch.id,
          customer_name: customerName.trim(),
          seats: ticketCount,
          total_price: selectedMatch.price * ticketCount
        }
      ]);

    // RESTORE SEATS IF INSERT FAILS
    if (bookingError) {
      await supabase
        .from('matches')
        .update({
          available_seats: updatedMatch.available_seats + ticketCount
        })
        .eq('id', selectedMatch.id);

      setError('Booking failed: ' + bookingError.message);
    } else {
      setMessage(
        `Booking successful! ${ticketCount} ticket(s) booked for ${selectedMatch.team1} vs ${selectedMatch.team2}.`
      );

      setCustomerName('');
      setQuantity(1);
      setSelectedMatch(null);

      await Promise.all([
        fetchMatches(),
        fetchBookings()
      ]);
    }

    setLoading(false);
  };

  return (
    <div className="app">

      {/* NAVBAR */}
      <nav className="navbar">
        <h2>🏏 Cricket Zone</h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#matches">Matches</a>
          <a href="#bookings">My Bookings</a>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="hero" id="home">
        <h1>Experience The Stadium Energy Live!</h1>

        <p>
          Be part of the excitement. Book your IPL tickets now!
        </p>

        <a href="#matches" className="hero-btn">
          View Schedule
        </a>
      </section>

      {/* MATCH SCHEDULE */}
      <section className="matches-section" id="matches">

        <h2>Match Schedule</h2>

        <p className="booking-info">
          Bookings: {bookings.length}
        </p>

        {dataLoading && (
          <p>Loading matches...</p>
        )}

        {error && (
          <p className="error-message">{error}</p>
        )}

        {message && (
          <p className="success-message">{message}</p>
        )}

        <div className="match-container">

          {matches.map((match) => (
            <div className="match-card" key={match.id}>

              <h3>
                {match.team1} vs {match.team2}
              </h3>

              <p>Date: {match.match_date}</p>

              <p>Venue: {match.venue}</p>

              <p>Ticket Price: ₹{match.price}</p>

              <p>
                Available Seats: {match.available_seats}
              </p>

              <button
                onClick={() => {
                  setSelectedMatch(match);
                  setError('');
                  setMessage('');
                }}
                disabled={
                  loading || match.available_seats === 0
                }
              >
                {match.available_seats === 0
                  ? 'Sold Out'
                  : 'Book Ticket'}
              </button>

            </div>
          ))}

        </div>

        {!dataLoading && matches.length === 0 && (
          <p>No matches available.</p>
        )}

      </section>

      {/* BOOKING FORM */}
      {selectedMatch && (
        <section className="booking-section">

          <h2>Book Your Ticket</h2>

          <h3>
            {selectedMatch.team1} vs {selectedMatch.team2}
          </h3>

          <p>
            Available seats: {selectedMatch.available_seats}
          </p>

          <label>Customer Name</label>

          <input
            type="text"
            placeholder="Enter your name"
            value={customerName}
            onChange={(e) =>
              setCustomerName(e.target.value)
            }
          />

          <label>Number of Tickets</label>

          <input
            type="number"
            min="1"
            max={selectedMatch.available_seats}
            value={quantity}
            onChange={(e) =>
              setQuantity(e.target.value)
            }
          />

          <h3>
            Total Price: ₹
            {selectedMatch.price * (Number(quantity) || 0)}
          </h3>

          <button
            onClick={bookTicket}
            disabled={loading}
          >
            {loading ? 'Booking...' : 'Confirm Booking'}
          </button>

          <button
            className="cancel-btn"
            onClick={() => {
              setSelectedMatch(null);
              setError('');
            }}
            disabled={loading}
          >
            Cancel
          </button>

        </section>
      )}

      {/* MY BOOKINGS */}
      <section className="bookings-section" id="bookings">

        <h2>My Bookings</h2>

        <div className="table-wrapper">

          <table>
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Match</th>
                <th>Quantity</th>
                <th>Total Price</th>
                <th>Booking Date</th>
              </tr>
            </thead>

            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>

                  <td>{booking.customer_name}</td>

                  <td>
                    {booking.matches
                      ? `${booking.matches.team1} vs ${booking.matches.team2}`
                      : 'Match unavailable'}
                  </td>

                  <td>{booking.seats}</td>

                  <td>₹{booking.total_price}</td>

                  <td>
                    {new Date(
                      booking.booking_date
                    ).toLocaleString()}
                  </td>

                </tr>
              ))}

              {bookings.length === 0 && (
                <tr>
                  <td colSpan="5">
                    No bookings yet.
                  </td>
                </tr>
              )}
            </tbody>

          </table>

        </div>

      </section>

      {/* FOOTER */}
      <footer>
        <p>
          © 2026 Cricket Zone | IPL Ticket Booking
        </p>
      </footer>

    </div>
  );
}

export default App;
