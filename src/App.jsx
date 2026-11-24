import { useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import MatchCard from "./components/MatchCard";

function App() {

    // Match details
    const matches = [
        {
            id: 1,
            team1: "CSK",
            team2: "MI",
            date: "20 April 2026",
            venue: "Chennai"
        },
        {
            id: 2,
            team1: "RCB",
            team2: "KKR",
            date: "22 April 2026",
            venue: "Bengaluru"
        },
        {
            id: 3,
            team1: "SRH",
            team2: "RR",
            date: "24 April 2026",
            venue: "Hyderabad"
        }
    ];

    // useState for booking functionality
    const [bookedMatches, setBookedMatches] = useState([]);

    // Book or cancel tickets
    function handleBooking(id) {

        if (bookedMatches.includes(id)) {

            setBookedMatches(
                bookedMatches.filter(matchId => matchId !== id)
            );

        } else {

            setBookedMatches([...bookedMatches, id]);

        }
    }

    return (
        <div>

            {/* Navbar Component */}
            <Navbar bookingCount={bookedMatches.length} />

            {/* Hero Component */}
            <Hero />

            {/* Upcoming Matches */}
            <section className="matches-section" id="matches">

                <h2 className="section-title">
                    Upcoming Matches
                </h2>

                <div className="match-container">

                    {matches.map((match) => (

                        <MatchCard
                            key={match.id}
                            team1={match.team1}
                            team2={match.team2}
                            date={match.date}
                            venue={match.venue}
                            isBooked={bookedMatches.includes(match.id)}
                            onBook={() => handleBooking(match.id)}
                        />

                    ))}

                </div>

            </section>

        </div>
    );
}

export default App;