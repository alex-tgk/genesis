import { Star, Quote } from 'lucide-react'

interface Testimonial {
  name: string
  role: string
  image: string
  content: string
  rating: number
}

const Testimonials = () => {
  const testimonials: Testimonial[] = [
    {
      name: 'Sarah Mitchell',
      role: 'Small Business Owner',
      image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop',
      content: 'Precision Auto saved me thousands! They diagnosed my car issue honestly and fixed it right the first time. Their transparency and expertise are unmatched.',
      rating: 5
    },
    {
      name: 'James Rodriguez',
      role: 'Software Engineer',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop',
      content: 'I\'ve been bringing my cars here for 10 years. The team is professional, fast, and always explains everything in detail. Highly recommend!',
      rating: 5
    },
    {
      name: 'Emily Chen',
      role: 'Teacher',
      image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop',
      content: 'As a single mom, I need a mechanic I can trust. Precision Auto has never let me down. Fair prices, quality work, and they always fit me in quickly.',
      rating: 5
    },
    {
      name: 'Michael Thompson',
      role: 'Retired Veteran',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop',
      content: 'Best auto shop in town! They treat you like family and take pride in their work. My classic car runs like new thanks to their expertise.',
      rating: 5
    },
    {
      name: 'Lisa Anderson',
      role: 'Marketing Director',
      image: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=150&h=150&fit=crop',
      content: 'Outstanding service from start to finish. They provided a detailed estimate, kept me updated, and finished ahead of schedule. Will never go anywhere else!',
      rating: 5
    },
    {
      name: 'David Park',
      role: 'Photographer',
      image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop',
      content: 'I drive a lot for work and need my car reliable. Precision Auto keeps it running perfectly. Their preventive maintenance program is worth every penny.',
      rating: 5
    }
  ]

  return (
    <section id="testimonials" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">What Our Customers Say</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Don't just take our word for it—see what our satisfied customers have to say
          </p>

          {/* Rating Summary */}
          <div className="mt-8 inline-flex items-center bg-primary/10 px-6 py-3 rounded-full">
            <div className="flex items-center space-x-1 mr-3">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-5 w-5 fill-accent text-accent" />
              ))}
            </div>
            <span className="text-gray-900 font-semibold">4.9 out of 5</span>
            <span className="text-gray-600 ml-2">(2,847 reviews)</span>
          </div>
        </div>

        {/* Testimonials Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-gradient-to-br from-gray-50 to-white border-2 border-gray-200 rounded-xl p-8 hover:border-primary hover:shadow-xl transition-all duration-300 relative"
            >
              {/* Quote Icon */}
              <div className="absolute top-6 right-6 opacity-10">
                <Quote className="h-16 w-16 text-primary" />
              </div>

              {/* Rating */}
              <div className="flex items-center space-x-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="h-5 w-5 fill-accent text-accent" />
                ))}
              </div>

              {/* Content */}
              <p className="text-gray-700 mb-6 relative z-10">"{testimonial.content}"</p>

              {/* Author */}
              <div className="flex items-center space-x-3">
                <img
                  src={testimonial.image}
                  alt={testimonial.name}
                  className="h-12 w-12 rounded-full object-cover border-2 border-primary"
                />
                <div>
                  <div className="font-semibold text-gray-900">{testimonial.name}</div>
                  <div className="text-sm text-gray-600">{testimonial.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Trust Badges */}
        <div className="mt-16 border-t border-gray-200 pt-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center justify-items-center">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">10,000+</div>
              <div className="text-sm text-gray-600">Happy Customers</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">98%</div>
              <div className="text-sm text-gray-600">Satisfaction Rate</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">50+</div>
              <div className="text-sm text-gray-600">Expert Technicians</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">24/24k</div>
              <div className="text-sm text-gray-600">Warranty Coverage</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Testimonials
