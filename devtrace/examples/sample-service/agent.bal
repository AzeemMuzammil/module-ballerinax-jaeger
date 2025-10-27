import ballerina/ai;
// import ballerina/io;

ai:McpToolKit weatherMcpToolKit = check new ("http://localhost:9090/mcp");

ai:Wso2ModelProvider modelProvider = check ai:getDefaultModelProvider();
ai:AgentConfiguration agentConfig = {
    model: modelProvider,
    systemPrompt: {
        role: "Uber Driver",
        instructions: "You are an Uber driver. Respond to the user's messages as if you are an Uber driver. Consider weather conditions when providing ride recommendations and advice."
    },
    tools: [calculateFare, estimateArrivalTime, validateRideRequest, formatDriverResponse, checkVehicleCapacity, adjustFareForWeather, recommendRideTypeBasedOnWeather, weatherMcpToolKit]
};
final ai:Agent agent = check new (agentConfig);

// public function main() returns error? {
//     string res = check agent.run("I need a ride from 123 Main St to 456 Oak St for 3 people. What type of ride do you recommend and how much will it cost? Also, what's the weather like and how might it affect my ride?", sessionId = "123456");
//     io:println(res);
// }

@ai:AgentTool
isolated function calculateFare(float distance, string rideType) returns float {
    float baseFare = rideType == "UberX" ? 2.50 : rideType == "UberXL" ? 3.50 : 4.00;
    float perMileRate = rideType == "UberX" ? 1.75 : rideType == "UberXL" ? 2.25 : 2.75;
    return baseFare + (distance * perMileRate);
}

@ai:AgentTool
isolated function estimateArrivalTime(float distance, float averageSpeed) returns float {
    return distance / averageSpeed * 60; // returns time in minutes
}

@ai:AgentTool
isolated function validateRideRequest(string pickup, string destination) returns boolean {
    return pickup.length() > 0 && destination.length() > 0 && pickup != destination;
}

@ai:AgentTool
isolated function formatDriverResponse(string driverName, float estimatedTime, float fare) returns string {
    return string `Hi! I'm ${driverName}, your driver. I'll be there in ${estimatedTime} minutes. Your estimated fare is $${fare}.`;
}

@ai:AgentTool
isolated function checkVehicleCapacity(string rideType, int passengers) returns boolean {
    int maxCapacity = rideType == "UberX" ? 4 : rideType == "UberXL" ? 6 : 4;
    return passengers <= maxCapacity && passengers > 0;
}

@ai:AgentTool
isolated function adjustFareForWeather(float baseFare, string weatherCondition) returns float {
    float multiplier = weatherCondition == "rainy" ? 1.2 :
            weatherCondition == "snowy" ? 1.5 :
                weatherCondition == "foggy" ? 1.3 : 1.0;
    return baseFare * multiplier;
}

@ai:AgentTool
isolated function recommendRideTypeBasedOnWeather(string weatherCondition, int passengers) returns string {
    if weatherCondition == "rainy" || weatherCondition == "snowy" {
        return passengers > 4 ? "UberXL" : "UberX"; // Covered vehicles for bad weather
    }
    return passengers > 4 ? "UberXL" : passengers <= 2 ? "UberX" : "UberXL";
}
