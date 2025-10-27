import ballerina/http;
import ballerina/io;
import ballerinax/devtrace as _;

// Simple HTTP service with tracing enabled
service / on new http:Listener(8080) {

    // POST endpoint for uber queries
    resource function post uber(@http:Payload json payload) returns string|error {
        string query = check payload.query;
        io:println("Handling request: POST /uber with query: " + query);

        // Run the agent with the query
        string res = check agent.run(query, sessionId = "1234");
        return res;
    }
}
