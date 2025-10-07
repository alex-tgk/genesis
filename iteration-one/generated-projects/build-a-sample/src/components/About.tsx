import { CheckCircle, Users, Clock, Award } from 'lucide-react'

const About = () => {
  const features = [
    {
      icon: <Users className="h-6 w-6" />,
      title: 'ASE Certified Technicians',
      description: 'Our team holds the highest industry certifications and undergoes continuous training.'
    },
    {
      icon: <Clock className="h-6 w-6" />,
      title: 'Fast Turnaround',
      description: 'Most repairs completed same-day, with transparent timelines from start to finish.'
    },
    {
      icon: <Award className="h-6 w-6" />,
      title: 'Warranty Backed',
      description: 'All repairs backed by our comprehensive 24-month/24,000-mile warranty.'
    },
    {
      icon: <CheckCircle className="h-6 w-6" />,
      title: 'Quality Parts',
      description: 'We use only OEM and premium aftermarket parts for lasting repairs.'
    }
  ]

  return (
    <section id="about" className="py-20 bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - Image */}
          <div className="relative order-2 lg:order-1">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <img
                  src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=400&h=300&fit=crop"
                  alt="Auto repair shop interior"
                  className="rounded-xl shadow-lg w-full h-48 object-cover"
                />
                <img
                  src="https://images.unsplash.com/photo-1632823469877-1f49a6e1c3c7?w=400&h=400&fit=crop"
                  alt="Mechanic with diagnostic tool"
                  className="rounded-xl shadow-lg w-full h-64 object-cover"
                />
              </div>
              <div className="space-y-4 pt-8">
                <img
                  src="https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=400&h=400&fit=crop"
                  alt="Car on lift"
                  className="rounded-xl shadow-lg w-full h-64 object-cover"
                />
                <img
                  src="https://images.unsplash.com/photo-1625047509168-a7026f36de04?w=400&h=300&fit=crop"
                  alt="Auto repair tools"
                  className="rounded-xl shadow-lg w-full h-48 object-cover"
                />
              </div>
            </div>

            {/* Decorative Badge */}
            <div className="absolute -bottom-6 -right-6 bg-white rounded-2xl shadow-2xl p-6 border-2 border-primary">
              <div className="text-4xl font-bold text-primary">25+</div>
              <div className="text-sm text-gray-600 font-semibold">Years Serving</div>
              <div className="text-sm text-gray-600 font-semibold">Our Community</div>
            </div>
          </div>

          {/* Right - Content */}
          <div className="order-1 lg:order-2">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">
              Your Trusted Automotive Partner Since 1998
            </h2>

            <p className="text-lg text-gray-600 mb-6">
              At Precision Auto Repair, we're more than just a mechanic shop—we're your partner in keeping
              your vehicle safe, reliable, and running at peak performance. Our family-owned business has
              been serving the community for over 25 years.
            </p>

            <p className="text-lg text-gray-600 mb-8">
              We believe in honest, transparent service. That's why we always provide detailed explanations
              of needed repairs, show you the old parts, and never recommend unnecessary work. Your trust is
              our most valuable asset.
            </p>

            {/* Features Grid */}
            <div className="grid sm:grid-cols-2 gap-6 mb-8">
              {features.map((feature, index) => (
                <div key={index} className="flex items-start space-x-3">
                  <div className="bg-primary text-white p-2 rounded-lg flex-shrink-0">
                    {feature.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">{feature.title}</h3>
                    <p className="text-sm text-gray-600">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>

            <a
              href="#contact"
              className="inline-flex items-center bg-primary text-white px-8 py-4 rounded-lg hover:bg-primary/90 transition-colors font-semibold"
            >
              Learn More About Us
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default About
