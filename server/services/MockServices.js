// Phase 1 adapters. Replace these implementations with approved MCP-backed
// implementations in Phase 2; the REST API and frontend remain unchanged.
export class RestaurantService { async list(){return [{id:'spice-route',name:'The Spice Route',area:'North Campus',demo:true},{id:'ammas-kitchen',name:'Amma’s Kitchen',area:'North Campus',demo:true}]} }
export class MenuService { async list(){return []} }
export class FoodOrderService { async create(order){return {id:order.id,status:'simulated-confirmed',...order}} }
export class ReservationService { async reserve(session){return {id:`RSV-${Date.now()}`,status:'simulated-confirmed',restaurant:session.restaurant,participants:session.members}} }
