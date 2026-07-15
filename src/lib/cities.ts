export interface City {
  name:     string
  province: string
  lat:      number
  lng:      number
}

// A handful of Canadian metros spread coast to coast — wide enough spread on
// the map that pings don't visually collide.
export const CITIES: City[] = [
  { name: 'Vancouver', province: 'BC', lat: 49.28, lng: -123.12 },
  { name: 'Calgary',   province: 'AB', lat: 51.05, lng: -114.07 },
  { name: 'Edmonton',  province: 'AB', lat: 53.55, lng: -113.49 },
  { name: 'Winnipeg',  province: 'MB', lat: 49.90, lng: -97.14  },
  { name: 'Toronto',   province: 'ON', lat: 43.65, lng: -79.38  },
  { name: 'Ottawa',    province: 'ON', lat: 45.42, lng: -75.70  },
  { name: 'Montreal',  province: 'QC', lat: 45.50, lng: -73.57  },
  { name: 'Halifax',   province: 'NS', lat: 44.65, lng: -63.57  },
]
