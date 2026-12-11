export interface FAQQuestion {
  id: string
  question: string
  answerHtml: string
}

export interface FAQCategory {
  id: string
  code: string
  title: string
  description: string
  questions: FAQQuestion[]
  related: Array<{ href: string; label: string }>
}

export const FAQ_CATEGORIES: FAQCategory[] = [
  {
    "id": "booking-and-requirements",
    "code": "A",
    "title": "Booking and requirements",
    "description": "What you need to book and collect a car.",
    "questions": [
      {
        "id": "a1",
        "question": "What do I need to hire a car with Queensland Car Rental?",
        "answerHtml": "You need a full driver licence, a Visa or Mastercard credit card in the main driver’s name for the bond, and photo ID. Overseas visitors can use a licence in English, or a licence with a certified English translation or an International Driving Permit. Under-25 drivers can hire selected cars. We confirm everything before your hire starts."
      },
      {
        "id": "a2",
        "question": "How do I book a hire car?",
        "answerHtml": "Book online at <a href=\"/car-rentals\">qldcarhire.com.au</a>, call <a href=\"tel:+611800753227\">1800 753 227</a> or message us on <a href=\"https://wa.me/61487223344?text=Hi%2C%20I%20have%20a%20question%20about%20car%20hire\" target=\"_blank\" rel=\"noopener\">WhatsApp</a>. Choose your car and dates, tell us where you want to collect it (Arundel, Broadbeach, delivery to your hotel or the airport) and we confirm the booking and the handover time."
      },
      {
        "id": "a3",
        "question": "How far in advance should I book?",
        "answerHtml": "Book as early as you can for the December–January school holidays, Easter and June–July, when cars sell out first. For delivery to a hotel or the airport we need at least 48 hours’ notice. Outside peak periods you can often book a few days ahead."
      },
      {
        "id": "a4",
        "question": "Can I add another driver?",
        "answerHtml": "<strong>Yes</strong>. Every extra driver must be named on the rental agreement and show a valid full licence before they drive. Only named drivers are covered by the included insurance. One additional driver is free; each further driver is $20 per hire."
      },
      {
        "id": "a5",
        "question": "What is the minimum age to hire a car?",
        "answerHtml": "The minimum age is 21, with a full licence held for at least 12 months. Drivers aged 21 to 24 can hire economy, hatchback, sedan and SUV models; prestige and sports cars need a driver aged 25 or over. Tell us the driver’s age when you book and we will show which cars are available."
      },
      {
        "id": "a6",
        "question": "Is there an upper age limit for hiring a car?",
        "answerHtml": "<strong>No</strong>. We do not set an upper age limit for drivers with a valid full licence."
      },
      {
        "id": "a7",
        "question": "Can I hire a car on P plates?",
        "answerHtml": "<strong>No</strong>. We need a full (open) driver licence, so P1 and P2 licence holders cannot hire our cars. Learner permits are not accepted either."
      },
      {
        "id": "a8",
        "question": "Can I change or cancel my booking?",
        "answerHtml": "<strong>Yes</strong>. You can change or cancel free of charge up to 48 hours before your pickup time. Cancellations within 48 hours are charged one day’s hire, and no-shows lose the first day’s hire. Refunds are processed within 5 business days. Contact us as early as possible by phone or <a href=\"https://wa.me/61487223344?text=Hi%2C%20I%20have%20a%20question%20about%20car%20hire\" target=\"_blank\" rel=\"noopener\">WhatsApp</a> and we will help you change dates, cars or the handover location."
      }
    ],
    "related": [
      {
        "href": "/car-hire-gold-coast",
        "label": "Gold Coast car hire →"
      },
      {
        "href": "/car-hire-brisbane",
        "label": "Brisbane car hire →"
      }
    ]
  },
  {
    "id": "prices-and-payment",
    "code": "B",
    "title": "Prices and payment",
    "description": "What car hire costs and what is included.",
    "questions": [
      {
        "id": "b1",
        "question": "How much does car hire cost on the Gold Coast?",
        "answerHtml": "Cars start from $69 a day. Weekly hire starts from $380 and monthly hire from $1,300 (Toyota Yaris, Hyundai i20, MG3) or $1,400 (VW Polo, Citroën C4, Kia Picanto). Scooters and Vespas start from $40 a day or $650 a month. Prices depend on the car, dates and season."
      },
      {
        "id": "b2",
        "question": "What is included in the price?",
        "answerHtml": "Insurance is included, there is no daily kilometre limit for travel within the approved area, and you get 24/7 support including breakdown help. Free delivery is included to Surfers Paradise, Broadbeach, Southport, Burleigh Heads and Coolangatta. Optional excess cover is extra."
      },
      {
        "id": "b3",
        "question": "Are there any hidden fees?",
        "answerHtml": "<strong>No</strong>. The costs that can apply are listed up front: optional excess cover, tolls you use, a $50 fee for approved trips outside the normal area, $90 a day for late returns, a $50 processing fee for any fines, and a $250 cleaning fee if the car comes back very dirty."
      },
      {
        "id": "b4",
        "question": "Do you charge an airport fee?",
        "answerHtml": "<strong>No</strong>. There is no airport surcharge for collecting or returning a car at Gold Coast Airport. We just need 48 hours’ notice for an airport delivery and 24 hours’ notice for an airport collection."
      },
      {
        "id": "b5",
        "question": "Is it cheaper to hire weekly or monthly?",
        "answerHtml": "<strong>Yes</strong>. Weekly hire starts from $380, which is cheaper per day than daily hire, and monthly hire starts from $1,300. If you need a car for three weeks or more, ask us for the monthly rate."
      },
      {
        "id": "b6",
        "question": "What payment methods do you accept?",
        "answerHtml": "The hire can be paid by Visa or Mastercard (credit or debit), Apple Pay or Google Pay, and monthly hires can also be paid by bank transfer. Payment is taken in full when the hire starts. The bond is held on a Visa or Mastercard credit card."
      },
      {
        "id": "b7",
        "question": "How can I get the cheapest car hire?",
        "answerHtml": "Book early for school holidays, choose a small car such as a Yaris or i20, and pick weekly or monthly hire if you need the car for longer. Free delivery to five Gold Coast areas and no airport surcharge also save you the cost of getting to a depot."
      }
    ],
    "related": [
      {
        "href": "/car-rentals",
        "label": "Browse cars & prices →"
      }
    ]
  },
  {
    "id": "bond-and-deposit",
    "code": "C",
    "title": "Bond and deposit",
    "description": "How the bond works and when you get it back.",
    "questions": [
      {
        "id": "c1",
        "question": "Do I need to pay a bond?",
        "answerHtml": "<strong>Yes</strong>, for standard hires. A $500 bond is held on a Visa or Mastercard credit card in the main driver’s name when the hire starts. Prestige and sports cars have a $2,000 bond. Monthly no-deposit hire is available from $1,499 a month."
      },
      {
        "id": "c2",
        "question": "When do I get my bond back?",
        "answerHtml": "The bond is released within 7 days of the car being returned and checked for damage, fuel, tolls and fines. Your bank can then take 3–10 business days to show the release on your statement."
      },
      {
        "id": "c3",
        "question": "Can I pay the bond with a debit card?",
        "answerHtml": "<strong>No</strong>. The bond must be held on a Visa or Mastercard credit card, although you can pay for the hire itself by debit card. If you do not have a credit card, ask about our no-deposit monthly hire."
      },
      {
        "id": "c4",
        "question": "What can be deducted from the bond?",
        "answerHtml": "Unpaid tolls, fines and their $50 processing fee, fuel, late return charges ($90 a day), cleaning ($250 if needed) and damage up to the excess amount. We explain any deduction before it is taken."
      }
    ],
    "related": []
  },
  {
    "id": "insurance-and-excess",
    "code": "D",
    "title": "Insurance and excess",
    "description": "What happens if the car is damaged.",
    "questions": [
      {
        "id": "d1",
        "question": "Is insurance included in car hire?",
        "answerHtml": "<strong>Yes</strong>. Insurance is included in every hire. If the car is damaged, you pay up to the excess of $3,000. Optional Excess Reduction, a one-off fee of $110, lowers your excess to $1,000."
      },
      {
        "id": "d2",
        "question": "What is car hire excess?",
        "answerHtml": "The excess is the most you pay towards the cost of damage to the hire car, or if it is stolen, when an insurance claim is made. The insurance covers the rest. Optional excess cover lowers the amount you would pay."
      },
      {
        "id": "d3",
        "question": "Do I need excess cover?",
        "answerHtml": "It is optional. Excess cover reduces what you pay if the car is damaged. It is worth considering if you are driving long distances, parking on busy streets or travelling with family. Some travel insurance and credit cards also cover hire car excess, so check yours first."
      },
      {
        "id": "d4",
        "question": "What is not covered by insurance?",
        "answerHtml": "Insurance and Excess Reduction do not cover damage caused by driving under the influence of alcohol or drugs, drivers not named on the agreement, beach, off-road or unsealed road driving, overhead and underbody damage, water damage, lost keys, or travel outside the approved area without our approval. In these cases you may have to pay the full cost of repairs."
      }
    ],
    "related": []
  },
  {
    "id": "tolls-fines-and-fees",
    "code": "E",
    "title": "Tolls, fines and fees",
    "description": "Tolls, speeding fines and other charges.",
    "questions": [
      {
        "id": "e1",
        "question": "Are tolls included in car hire?",
        "answerHtml": "<strong>No</strong>. Tolls are not included, and our cars are not registered with a toll account. Add the car to your own Linkt account or buy a Linkt visitor pass before using a toll road, and remove it when the hire ends. Unpaid toll notices are passed on to you with a $50 processing fee. The M1 between Brisbane and the Gold Coast has no tolls; some Brisbane motorways and tunnels do."
      },
      {
        "id": "e2",
        "question": "What happens if I get a speeding or parking fine?",
        "answerHtml": "Fines are your responsibility. When we receive a fine for your hire, we nominate you as the driver or pass on the cost, and a $50 processing fee applies. Demerit points go on your licence."
      },
      {
        "id": "e3",
        "question": "What happens if I return the car late?",
        "answerHtml": "Late returns are charged at $90 a day. If you need the car longer, message us before the return time and we will try to extend your hire."
      },
      {
        "id": "e4",
        "question": "Is there a cleaning fee?",
        "answerHtml": "Only if the car comes back very dirty, for example with sand, pet hair, food or smoke smells. The cleaning fee is $250. Normal use is fine."
      },
      {
        "id": "e5",
        "question": "Can I smoke or take pets in the car?",
        "answerHtml": "<strong>No</strong>. Smoking and pets are not allowed in our cars unless we have approved it in writing. Assistance animals are welcome. A $250 cleaning fee applies if the car needs extra cleaning."
      }
    ],
    "related": []
  },
  {
    "id": "delivery-pickup-and-returns",
    "code": "F",
    "title": "Delivery, pickup and returns",
    "description": "Where and how you collect and return the car.",
    "questions": [
      {
        "id": "f1",
        "question": "Where do I pick up my hire car?",
        "answerHtml": "You can collect your car from our Arundel depot (5 Wrights Place, Arundel) or the Broadbeach pickup point (90 Surf Parade, Broadbeach), or we can deliver it to your hotel, Airbnb or Gold Coast Airport."
      },
      {
        "id": "f2",
        "question": "Do you deliver hire cars to hotels?",
        "answerHtml": "<strong>Yes</strong>. We deliver to hotels and Airbnbs, free of charge in Surfers Paradise, Broadbeach, Southport, Burleigh Heads and Coolangatta. Please give us 48 hours’ notice for a delivery and 24 hours’ notice for a collection."
      },
      {
        "id": "f3",
        "question": "Which areas get free delivery?",
        "answerHtml": "Surfers Paradise, Broadbeach, Southport, Burleigh Heads and Coolangatta. For other Gold Coast suburbs and Brisbane, ask us and we will confirm the delivery fee when you book."
      },
      {
        "id": "f4",
        "question": "What are your opening hours?",
        "answerHtml": "We are open 9am to 8pm Monday to Saturday and 10am to 8pm on Sunday. Early and after-hours handovers can be arranged. Support is available 24/7."
      },
      {
        "id": "f5",
        "question": "Can I collect or return the car after hours?",
        "answerHtml": "<strong>Yes</strong>, after-hours handovers can be arranged. Tell us your flight or arrival time when you book."
      },
      {
        "id": "f6",
        "question": "How do I return the car?",
        "answerHtml": "Return it to the agreed place and time with the same fuel level you received it with. If the tank is lower, we charge the fuel needed to refill it plus a $20 refuelling fee. If we delivered the car, we can collect it from your hotel or the airport with 24 hours’ notice."
      },
      {
        "id": "f7",
        "question": "Can I extend my hire?",
        "answerHtml": "<strong>Yes</strong>, if the car is available. Message us before your return time. Extending is cheaper than a late return, which is charged at $90 a day."
      }
    ],
    "related": [
      {
        "href": "/car-hire-gold-coast",
        "label": "Gold Coast car hire →"
      },
      {
        "href": "/locations",
        "label": "Locations →"
      }
    ]
  },
  {
    "id": "airports",
    "code": "G",
    "title": "Airports",
    "description": "Gold Coast and Brisbane Airport hire.",
    "questions": [
      {
        "id": "g1",
        "question": "Can I hire a car at Gold Coast Airport?",
        "answerHtml": "<strong>Yes</strong>. We meet you at Gold Coast Airport (Coolangatta) with your car, with no airport surcharge and no queues at a rental desk. We need 48 hours’ notice and your flight number, and 24 hours’ notice to collect the car at the end of your hire."
      },
      {
        "id": "g2",
        "question": "What happens if my flight is delayed?",
        "answerHtml": "We track your flight number, so tell us when you book. If your flight is delayed we adjust the handover time at no extra cost. If you land after 10pm, we can hand the car over that night or first thing the next morning."
      },
      {
        "id": "g3",
        "question": "Do you offer car hire at Brisbane Airport?",
        "answerHtml": "<strong>Yes</strong>. We offer meet and greet at Brisbane Airport and delivery to the Brisbane CBD and inner suburbs. Book at least 48 hours ahead. A delivery fee from $60 applies, and we confirm it when you book."
      },
      {
        "id": "g4",
        "question": "Is it better to hire a car at the airport or get it delivered to my hotel?",
        "answerHtml": "If you are driving straight to the hinterland or theme parks, collect at the airport. If you are staying in Surfers Paradise, Broadbeach, Southport, Burleigh or Coolangatta and resting the first day, free hotel delivery saves you a day’s hire."
      }
    ],
    "related": [
      {
        "href": "/car-hire-gold-coast-airport",
        "label": "Gold Coast Airport hire →"
      },
      {
        "href": "/car-hire-brisbane-airport",
        "label": "Brisbane Airport hire →"
      }
    ]
  },
  {
    "id": "monthly-and-long-term-hire",
    "code": "H",
    "title": "Monthly and long-term hire",
    "description": "Hiring for a month or longer.",
    "questions": [
      {
        "id": "h1",
        "question": "How much is monthly car hire?",
        "answerHtml": "Monthly hire starts from $1,300 for a Toyota Yaris, Hyundai i20 or MG3, and from $1,400 for a VW Polo, Citroën C4 or Kia Picanto. No-deposit monthly hire starts from $1,499. Insurance and 24/7 support are included."
      },
      {
        "id": "h2",
        "question": "What is included in long-term car hire?",
        "answerHtml": "Insurance, registration, scheduled servicing, tyre replacement for normal wear, 24/7 support including breakdown help, and no daily kilometre limit within the approved area. If your car needs repairs, we swap it for a similar car."
      },
      {
        "id": "h3",
        "question": "Who uses monthly car hire?",
        "answerHtml": "Contractors and workers on projects, people between cars or waiting for a new car, visitors staying a few months, and anyone whose car is off the road. Many customers choose monthly hire instead of buying or leasing."
      },
      {
        "id": "h4",
        "question": "Is monthly car hire better than a car subscription or lease?",
        "answerHtml": "Monthly hire has no long contract: you can hire for one month and extend. Insurance and support are included. A lease locks you in for years; a subscription is similar to monthly hire but often has sign-up fees. <a href=\"/rent-to-own\">rent to own</a> is an option if you want to own the car."
      },
      {
        "id": "h5",
        "question": "What is the longest I can hire a car for?",
        "answerHtml": "There is no fixed maximum. Monthly hires can be extended month by month. If you want to keep the car permanently, ask about <a href=\"/rent-to-own\">rent to own</a>."
      }
    ],
    "related": [
      {
        "href": "/car-rentals",
        "label": "Browse the fleet →"
      }
    ]
  },
  {
    "id": "no-deposit-hire",
    "code": "I",
    "title": "No-deposit hire",
    "description": "Hiring without a bond.",
    "questions": [
      {
        "id": "i1",
        "question": "Can I hire a car with no deposit?",
        "answerHtml": "<strong>Yes</strong>. No-deposit monthly hire starts from $1,499 a month. You need to be 21 or over with a full licence, live in Queensland, and show photo ID, proof of address and proof of income. It is available on our economy and hatchback range."
      },
      {
        "id": "i2",
        "question": "What is the difference between no-deposit and standard hire?",
        "answerHtml": "Standard hire has a bond held on a credit card. No-deposit hire has no bond, and the monthly price is slightly higher (from $1,499 instead of from $1,300)."
      }
    ],
    "related": []
  },
  {
    "id": "rent-to-own",
    "code": "J",
    "title": "Rent to own",
    "description": "How rent to own works.",
    "questions": [
      {
        "id": "j1",
        "question": "How does rent to own a car work?",
        "answerHtml": "You choose a car, apply with ID, proof of income and proof of address, and we review your application within 24 hours. Once approved you can drive away in 24–48 hours and make regular payments. Registration, insurance and servicing are included. You can return, swap, buy out or keep paying."
      },
      {
        "id": "j2",
        "question": "Do you do a credit check for rent to own?",
        "answerHtml": "There is no bank credit check. We approve based on your income, ID and address, so people with bad credit or no credit history can apply."
      },
      {
        "id": "j3",
        "question": "Can I rent to own a car with bad credit?",
        "answerHtml": "<strong>Yes</strong>. Approval is based on your current income, not your credit score, so bad credit does not stop you applying."
      },
      {
        "id": "j4",
        "question": "Can I rent to own a car on Centrelink?",
        "answerHtml": "<strong>Yes</strong>. Centrelink payments are accepted as income if they are regular and cover the weekly payments. Approval is based on regular income you can show."
      },
      {
        "id": "j5",
        "question": "What documents do I need for rent to own?",
        "answerHtml": "Photo ID (driver licence), proof of income (such as payslips or bank statements) and proof of address (such as a utility bill)."
      },
      {
        "id": "j6",
        "question": "Is rent to own worth it?",
        "answerHtml": "It suits people who need a car now and cannot get bank finance. It is quick to start, includes rego, insurance and servicing, and lets you return or swap the car. Total payments are usually higher than buying with a car loan, so compare both if you can get finance."
      },
      {
        "id": "j7",
        "question": "What happens at the end of a rent to own agreement?",
        "answerHtml": "You can buy the car out, keep paying, swap to another car or return it. The buy-out price is set in your agreement at the start, so you know exactly what it costs to own the car at the end of the term."
      }
    ],
    "related": [
      {
        "href": "/rent-to-own",
        "label": "Rent to own →"
      }
    ]
  },
  {
    "id": "young-drivers",
    "code": "K",
    "title": "Young drivers",
    "description": "Hiring under 25.",
    "questions": [
      {
        "id": "k1",
        "question": "Can I hire a car if I am under 25?",
        "answerHtml": "<strong>Yes</strong>. Drivers aged 21 to 24 can hire economy, hatchback, sedan and SUV models with a full licence held for at least 12 months. A young driver fee of $15 a day applies. Prestige and sports cars need a driver aged 25 or over."
      },
      {
        "id": "k2",
        "question": "Is there a young driver fee?",
        "answerHtml": "<strong>Yes</strong>. Drivers aged 21 to 24 pay a young driver fee of $15 a day. Tell us the driver’s age when booking and we will show the total price."
      }
    ],
    "related": []
  },
  {
    "id": "international-visitors-and-licences",
    "code": "L",
    "title": "International visitors and licences",
    "description": "Driving in Queensland on an overseas licence.",
    "questions": [
      {
        "id": "l1",
        "question": "Can I hire a car with an overseas licence?",
        "answerHtml": "<strong>Yes</strong>. Visitors can drive in Queensland on a current overseas licence for the type of vehicle they are driving. If your licence is not in English, you must also carry an English translation or an International Driving Permit. Bring your passport as ID."
      },
      {
        "id": "l2",
        "question": "Do I need an International Driving Permit?",
        "answerHtml": "Only if your licence is not in English. Then you need an International Driving Permit or an official English translation (for example by a NAATI-certified translator) as well as your original licence."
      },
      {
        "id": "l3",
        "question": "How long can I drive on an overseas licence in Queensland?",
        "answerHtml": "Visitors can drive on a valid overseas licence while visiting. If you become a permanent resident, you must change to a Queensland licence within 3 months. Check <a href=\"https://www.qld.gov.au/transport/licensing/driver-licensing/overseas\" target=\"_blank\" rel=\"noopener\">qld.gov.au</a> for your situation."
      },
      {
        "id": "l4",
        "question": "Which side of the road do you drive on in Australia?",
        "answerHtml": "The left. The driver sits on the right side of the car. Take extra care at roundabouts (give way to cars already on the roundabout, coming from your right) and when turning."
      }
    ],
    "related": []
  },
  {
    "id": "driving-in-queensland",
    "code": "M",
    "title": "Driving in Queensland",
    "description": "Road rules and tips.",
    "questions": [
      {
        "id": "m1",
        "question": "What are the speed limits in Queensland?",
        "answerHtml": "The default limit is 50 km/h in built-up areas and 100 km/h outside them unless signs show otherwise. Some motorways are 110 km/h. School zones are usually 40 km/h at signed times. Speed and mobile phone cameras are common."
      },
      {
        "id": "m2",
        "question": "What are the child seat rules in Queensland?",
        "answerHtml": "Children under 7 must be in an approved child restraint. Babies under 6 months must face backwards; children 6 months to 4 years use a rear- or forward-facing seat with a harness; children 4 to 7 use a booster seat. Baby and booster seats are $10 a day each, capped at $70 per hire. Ask for them when booking."
      },
      {
        "id": "m3",
        "question": "Can I drive the hire car to New South Wales or Byron Bay?",
        "answerHtml": "Trips outside the normal area need our approval first and a $50 fee applies. Byron Bay is about an hour south of the Gold Coast. Ask us before you go."
      },
      {
        "id": "m4",
        "question": "Can I take the hire car on the beach or unsealed roads?",
        "answerHtml": "<strong>No</strong>. Beach, off-road and unsealed road driving is not allowed in our hire cars, and damage from it is not covered by insurance."
      },
      {
        "id": "m5",
        "question": "Where can I park on the Gold Coast?",
        "answerHtml": "Most beachside streets in Surfers Paradise and Broadbeach have paid or time-limited parking; shopping centres often have free parking for a few hours. Check the signs, as parking fines are passed on with a $50 processing fee."
      }
    ],
    "related": []
  },
  {
    "id": "vehicles",
    "code": "N",
    "title": "Vehicles",
    "description": "Choosing the right car.",
    "questions": [
      {
        "id": "n1",
        "question": "What cars do you have?",
        "answerHtml": "More than 70 vehicles: small cars (Yaris, i20, MG3, Picanto), sedans, SUVs and 7-seaters, vans, prestige cars (such as Mercedes-Benz, BMW, Audi, Porsche, Maserati, Range Rover, Bentley and Tesla) and scooters and Vespas. <a href=\"/car-rentals\">Browse the full fleet online.</a>"
      },
      {
        "id": "n2",
        "question": "Do you have 7-seater cars?",
        "answerHtml": "<strong>Yes</strong>. We have 7-seat SUVs and people movers for families and groups. Ask for baby or booster seats when you book."
      },
      {
        "id": "n3",
        "question": "Can I hire a luxury or sports car?",
        "answerHtml": "<strong>Yes</strong>. Our prestige range is popular for weddings, birthdays, events and corporate visits. Drivers must be 25 or over, and a $2,000 bond applies."
      },
      {
        "id": "n4",
        "question": "Do you hire wedding cars?",
        "answerHtml": "<strong>Yes</strong>, as self-drive prestige cars for weddings, formals and events. We can deliver the car to your venue. Book early for spring and summer weekends. We do not provide chauffeurs."
      },
      {
        "id": "n5",
        "question": "Do you hire scooters and Vespas?",
        "answerHtml": "<strong>Yes</strong>, from $40 a day or $650 a month. Our Vespa is a 50cc model, which you can ride on a car licence in Queensland; larger scooters need a motorcycle licence. A helmet is included with every scooter hire and must be worn."
      },
      {
        "id": "n6",
        "question": "Do you hire vans?",
        "answerHtml": "<strong>Yes</strong>. We have 8-seat people movers and cargo vans for moving, groups and work, available on request. A standard car licence covers vans up to 4.5 tonnes and 12 seats including the driver."
      },
      {
        "id": "n7",
        "question": "Can I choose the exact car model?",
        "answerHtml": "<strong>Yes</strong>. The car you book online is the model you receive. If it becomes unavailable, we offer a similar or better car at no extra cost."
      },
      {
        "id": "n8",
        "question": "Do you hire cars for Uber or rideshare?",
        "answerHtml": "<strong>Yes</strong>, on weekly and monthly hire and rent to own. Tell us when you book that the car will be used for rideshare so we can set it up correctly."
      }
    ],
    "related": [
      {
        "href": "/car-rentals",
        "label": "Our fleet →"
      }
    ]
  },
  {
    "id": "breakdowns-accidents-and-support",
    "code": "O",
    "title": "Breakdowns, accidents and support",
    "description": "Help during your hire.",
    "questions": [
      {
        "id": "o1",
        "question": "What happens if the car breaks down?",
        "answerHtml": "Call our 24/7 support line on <a href=\"tel:+611800753227\">1800 753 227</a>. We arrange breakdown help and, if needed, a replacement car. Do not arrange repairs yourself without talking to us first."
      },
      {
        "id": "o2",
        "question": "What should I do after an accident in a hire car?",
        "answerHtml": "Make sure everyone is safe and call <a href=\"tel:000\">000</a> if anyone is hurt. Swap details with the other driver, take photos, and report it to the police if required. Then call us on <a href=\"tel:+611800753227\">1800 753 227</a>. Do not admit fault. Your excess applies to damage claims."
      },
      {
        "id": "o3",
        "question": "Is support available 24/7?",
        "answerHtml": "<strong>Yes</strong>. Phone or <a href=\"https://wa.me/61487223344?text=Hi%2C%20I%20have%20a%20question%20about%20car%20hire\" target=\"_blank\" rel=\"noopener\">WhatsApp</a> support is available 24 hours a day, 7 days a week, for breakdowns and help during your hire."
      }
    ],
    "related": []
  },
  {
    "id": "brisbane-and-other-areas",
    "code": "P",
    "title": "Brisbane and other areas",
    "description": "Hiring outside the Gold Coast.",
    "questions": [
      {
        "id": "p1",
        "question": "Do you have cars in Brisbane?",
        "answerHtml": "<strong>Yes</strong>. We have over 20 cars available for Brisbane, with delivery to the CBD and inner suburbs, meet and greet at Brisbane Airport, or handover at an agreed meeting point."
      },
      {
        "id": "p2",
        "question": "Can I hire a car one way between Brisbane and the Gold Coast?",
        "answerHtml": "One-way hire is available on request. Tell us where you want to collect and return the car and we will confirm the price. The drive is about an hour on the M1, which has no tolls."
      },
      {
        "id": "p3",
        "question": "Do you hire cars on the Sunshine Coast, in Cairns or Townsville?",
        "answerHtml": "Service to other Queensland areas is available on request. Contact us with your dates and location and we will tell you what we can arrange."
      }
    ],
    "related": [
      {
        "href": "/car-hire-brisbane",
        "label": "Brisbane car hire →"
      },
      {
        "href": "/locations",
        "label": "All locations →"
      }
    ]
  }
]

export const FAQ_TOTAL = 78

