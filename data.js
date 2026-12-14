const MAP_CENTER=[22.0630,88.1050], DEFAULT_ZOOM=13, INDUSTRIAL_CORE=[22.0480,88.1020];
const EXISTING_STATIONS=[
{id:'durgachak',name:'Priyambada Housing Estate / Supermarket',lat:22.0712,lng:88.1381,radius:2200,type:'Continuous (CAAQMS)'},
{id:'dock',name:'WBIIDC Industrial Zone (Chiranjibpur / Dock Belt)',lat:22.045,lng:88.110,radius:2000,type:'Manual WBPCB'},
{id:'bhawanipur',name:'Bhawanipur Industrial-Urban Edge',lat:22.083,lng:88.115,radius:1800,type:'Manual WBPCB'},
{id:'raichak',name:'Bhunia Raichak Western Stretch',lat:22.055,lng:88.065,radius:1800,type:'Manual WBPCB'}];
const CANDIDATE_ZONES=[
{id:'township',name:'Haldia Township (Port Residential Colony)',lat:22.0365,lng:88.0785,populationDensityScore:8,industrialActivityScore:5,vulnerabilityScore:8,landUse:'Residential / port colony',sensitiveLandmarks:['Township schools','Port housing'],estimatedPopulation:18500},
{id:'hatiberia',name:'Hatiberia (HIT Campus & Student Residential Belt)',lat:22.051,lng:88.073,populationDensityScore:7,industrialActivityScore:4,vulnerabilityScore:7,landUse:'Education / student housing',sensitiveLandmarks:['Haldia Institute of Technology','Hostels'],estimatedPopulation:14200},
{id:'ranichak',name:'Ranichak & City Centre Transit Corridor',lat:22.0645,lng:88.0965,populationDensityScore:8,industrialActivityScore:6,vulnerabilityScore:6,landUse:'Mixed use / transit',sensitiveLandmarks:['City Centre','Schools'],estimatedPopulation:21300},
{id:'balughata',name:'Balughata (Riverfront & Dock-Adjacent Housing)',lat:22.0315,lng:88.0935,populationDensityScore:6,industrialActivityScore:8,vulnerabilityScore:8,landUse:'Riverfront / dock edge',sensitiveLandmarks:['Dock-adjacent housing'],estimatedPopulation:11900},
{id:'debhog',name:'Debhog / Manjushree Residential Pocket',lat:22.068,lng:88.118,populationDensityScore:7,industrialActivityScore:6,vulnerabilityScore:7,landUse:'Residential / commercial',sensitiveLandmarks:['Manjushree market','Schools'],estimatedPopulation:16700},
{id:'joynagar',name:'Joynagar Suburban Residential Zone',lat:22.0865,lng:88.092,populationDensityScore:6,industrialActivityScore:3,vulnerabilityScore:8,landUse:'Suburban residential',sensitiveLandmarks:['Joynagar schools'],estimatedPopulation:12800}];
