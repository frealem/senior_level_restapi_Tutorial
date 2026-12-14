    import { NextRequest,NextResponse } from 'next/server'
    import {createShipmentSchema,getShipmentSchema} from '@/lib/validations/shipment'
    import {createClient} from '@supabase/supabase-js'

    const supabase=createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    export async function GET(req:NextRequest){
        const {searchParams}=new URL(req.url)

        const queryResult=getShipmentSchema.safeParse(
            {status:searchParams.get('status') ?? undefined,
            page:searchParams.get('page') ?? 1,
            limit:searchParams.get('limit') ?? 10
        })

        if(!queryResult.success){
            return NextResponse.json({error:"Invaid query parameters",details:queryResult.error.flatten()},
        {status:400})
        }

        const {status,page,limit}=queryResult.data;
        const from=(page-1)*limit;
        const to=from + limit - 1;

        let query=supabase
        .from('shipments')
        .select("*",{count:'exact'})
        .order('created_at',{ascending:false})
        .range(from,to)
        
        if(status){
            query=query.eq('status',status)
        }

        const {data,count,error}=await query;

        if(error){
            return NextResponse.json({error:"Failed to fetch shipments",details:error.message},{status:500})
        }

        return NextResponse.json({data,
            meta:{page,limit,total:count ?? 0,
                totalPages:Math.ceil((count ?? 0)/limit)}})            
    }

    // POST with x-indempotency-key

    export async function POST(req:Request){
        const idempotency= req.headers.get('x-idempotency-key');
        let rawBody:unknown;

        try {
           rawBody=await req.json();

        }catch{
            return NextResponse.json({error:"Malformed JSON body"},{status:400})
        }

        const validation=createShipmentSchema.safeParse(rawBody);

        if(!validation.success){
            return NextResponse.json({error:"Invalid shipment data",details:validation.error.flatten()},{status:400})
        }
         const {trackingCode,destination,weight_kg}=validation.data;

         if(idempotency){
            const{data:existing}=await 
            supabase
            .from('shipments')
            .select('*')
            .eq('idempotency_key',idempotency)
            .maybeSingle();

            if(existing){
                return NextResponse.json({message:"Idempotent replay",data:existing},{status:200})
            }
         }

         const {data,error}=await supabase
         .from('shipments')
         .insert({idempotency_key:idempotency,tracking_code:trackingCode,destination,weight_kg})
         .select()
         .single();
         
         if(error?.code==="23505"){
            return NextResponse.json({error:"Failed to create shipment"},{status:409});
         }

         if(error){
            return NextResponse.json({error:"Database error"},{status:500})
         }

         return NextResponse.json({data},{status:201})
    }

   
