package com.spartanlabs.testing.integration.webtools.scraping

import com.spartanlabs.webtools.scraping.Connector
import com.sun.net.httpserver.HttpServer
import org.junit.jupiter.api.Tag
import java.io.File
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.URLClassLoader
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

// Integration - Connector.skrape over a real HTTP exchange with a loopback server, once on the tests'
// own class path and once with Logback off it, as in an application that brings no Logback.
@Tag("integration")
class ConnectorSkrapeTest {

    private val page = "<html><body><p>Scraped from the loopback server</p></body></html>"
    private lateinit var server: HttpServer

    private val pageUrl: String
        get() = "http://127.0.0.1:${server.address.port}/page"

    @BeforeTest
    fun startServer() {
        server = HttpServer.create(InetSocketAddress(InetAddress.getByName("127.0.0.1"), 0), 0)
        server.createContext("/page") { exchange ->
            val body = page.toByteArray(Charsets.UTF_8)
            exchange.responseHeaders.add("Content-Type", "text/html; charset=utf-8")
            exchange.sendResponseHeaders(200, body.size.toLong())
            exchange.responseBody.use { it.write(body) }
        }
        server.start()
    }

    @AfterTest
    fun stopServer() = server.stop(0)

    @Test
    fun `skrape returns the text of a fetched page`() {
        assertEquals(Result.success(page), Connector() skrape pageUrl)
    }

    @Test
    fun `skrape returns the text of a fetched page with Logback off the class path`() {
        val withoutLogback = System.getProperty("java.class.path").split(File.pathSeparator)
            .map(::File)
            .filterNot { it.name.startsWith("logback-") }
            .map { it.toURI().toURL() }
            .toTypedArray()

        // The platform class loader as parent keeps the tests' own class path, Logback included, out of reach.
        URLClassLoader(withoutLogback, ClassLoader.getPlatformClassLoader()).use { loader ->
            assertFailsWith<ClassNotFoundException> { loader.loadClass("ch.qos.logback.classic.Logger") }

            val connector = loader.loadClass(Connector::class.java.name)
            // Kotlin appends a hash to the JVM name of a function that returns a Result, and hands a
            // success back as the bare value: a failure would come back as that loader's Result.Failure.
            val skrape = connector.methods.single { it.name.substringBefore('-') == "skrape" }
            val outcome = skrape.invoke(connector.getDeclaredConstructor().newInstance(), pageUrl)

            assertEquals<Any?>(page, outcome)
        }
    }
}
