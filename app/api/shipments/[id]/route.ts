    import {NextRequest,NextResponse} from 'next/server';
    import {createClient} from '@supabase/supabase-js';
    import {z} from 'zod';
    import {updateShipmentSchema} from '@/lib/validations/shipment';

    const supabase=createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const uuidSchema=z.string().uuid('Invalid shipment ID format');

    type RouteContext={
        params:Promise<{id:string}>
    }

    export async function PATCH(req:NextRequest,context:RouteContext){
        const {id}= await context.params;

        const checkId=uuidSchema.safeParse(id);

        if(!checkId.success){
            return NextResponse.json({error:"Invalid uuid format for shipment update"});
        }
        let rawBody:unknown;
        try {
            rawBody=req.json()
        }

        catch (error) {
            return NextResponse.json({error:"malformed json data"},{status:400})
        }

        const validatedData=updateShipmentSchema.safeParse(rawBody)   
        if (!validatedData.success){
        return NextResponse.json({error:"Invalid data for shipment update",details:validatedData.error.flatten},{status:400});
        }


        const{data,error}=await supabase
        .from('shipments')
        .update(validatedData)
        .eq("id",id)
        .select()
        .maybeSingle()

        if(error){
            return NextResponse.json({error:"the database is not updated still try again"},{status:500})
        }

        if(!data){
            return NextResponse.json({error:"there is no shipmentdata updated"},{status:404})
        }
        
        return NextResponse.json({data})

    }

    export async function DELETE(_req:NextRequest,context:RouteContext){
        const {id}=await context.params
        const idCheck=uuidSchema.safeParse(id)

        if(!idCheck.success){
            return NextResponse.json({error:"no shipment to be deleted since no Id is provided"},{status:400})
        }
        
    const {data,error}=await supabase.from('shipments').delete().eq("id",id).select("id").maybeSingle()
    
        if(error){
            return NextResponse.json({error:"Deleting data bring error"})
        }

        if (!data){
            return NextResponse.json({error:"no shipment found"},{status:404});
        }

        return NextResponse.json({deleted:true,id:data.id})
}

    